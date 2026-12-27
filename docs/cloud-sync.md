# Cloud sync

Optional sync of the user's data through **their own Google Drive**. There is no Gimlagun server:
the browser talks to Google directly and stores one file in the app's hidden Drive folder
(`appDataFolder`, scope `drive.appdata`), which no other app can read. `localStorage` stays the main
copy, so the app never waits for the network.

The feature is off, and invisible, unless the build has `VITE_GOOGLE_CLIENT_ID`.

## What is synced

The contents of a `Backup` (`src/lib/backup.ts`): routines, plans, sessions, logged results,
favorites and the profile. Theme, units, sounds, drafts and the workout in progress stay on each
device.

The profile is one item with the id `profile`. The newest edit wins as a whole, and clearing it
leaves a tombstone. Meta written before it was synced has no `profile` entry, which reads as empty.

## Merging

`src/lib/syncMerge.ts` is pure. Next to the data, every device keeps **meta**: one entry per item,
by collection and id (a favorite's id is its key, the profile's is `profile`).

```ts
type ItemMeta = { h: string; t: number; d?: true } // content hash, change time (ms), deleted
type SyncMeta = Record<SyncCollection, Record<string, ItemMeta>>
```

- **`touchMeta(meta, data, now, protectedIds)`** compares the data with the meta, so no code that
  saves data needs to know about sync. New or changed hash: a new `t`. Id gone: becomes a tombstone
  (`d: true`). Unchanged: the same entry. A new `t` is always greater than the entry's previous one,
  whatever the clock says: `Math.max(candidate, previous.t + 1)`, where the candidate is the item's
  `updatedAt` for routines and plans when it is later than the previous `t`, otherwise `now`. An item
  without any entry uses its own date (`updatedAt`, `finishedAt`, `createdAt`; `now` for favorites).
- **`mergeSync(local, remote, { keepLocal })`**: per id, the entry with the greater `t` wins,
  tombstones included; on equal `t` the greater `h` wins, so all devices choose the same one. An id
  one side does not know is taken from the other: a missing item without a tombstone is never a
  deletion. This also repairs an upload that overwrote another device's: that device adds its items
  back on its next sync.
- **`keepLocal`** is used for the first sync after connecting. Remote tombstones never delete a local
  item then; the item gets `t = tombstone.t + 1`.
- Entries dropped as unreadable by `readValidatedList` are not deletions. An id that is missing
  locally but appears in the raw text of a quarantine entry newer than the last sync is "protected":
  its meta is removed rather than turned into a tombstone, so the cloud copy restores it.
- Order after a merge: routines and plans keep the local order with new ones appended by `createdAt`;
  sessions are sorted by `finishedAt` and logged results by `createdAt`, newest first.

## The file

`gimlagun-sync.json`: `{ app: 'gimlagun', kind: 'sync', version: 1, meta, data: Backup }`. A file
that does not validate, or has another version, is an `unreadable` error and is **never
overwritten**. Drive allows two files with one name (two devices connecting at once): merge them all,
write to the oldest, then delete the others.

## A sync run

Runs under `navigator.locks` (when available), so only one tab syncs.

1. List the files. One file with the known `md5Checksum` and nothing pending: done.
2. Download, unless the checksum is the known one.
3. Applying data is only safe on some routes (`isSyncSafePath`): not in editors, `/log`, `/history`,
   `/progress` or the workout, which hold their own copy of the data. On others, stop and run again
   once the user reaches a safe one.
4. In one synchronous step: touch, read the local data, merge, store data and meta, and
   `notifyDataReplaced()`. If the data does not fit, roll back and stop with a `storage` error.
5. Upload if the merged meta differs from the remote one. Changes made during the upload stay
   pending.

After every `await`, check that sync is still connected: the user may have disconnected or deleted
all data. Deleting all data disconnects first, so it never empties the cloud copy.

## Access

Google Identity Services' token model. Browser-only apps get no refresh token, and access tokens are
short-lived. The token is kept **in memory only**, so after a reload or once it expires, the state is
`needs-access` until the user taps "Sync now". Never open the popup without a tap. The script is
loaded only once the user opens the connect panel, or at start when already connected.

That is the normal state after every launch, so it is never shown as a problem. The user can tap in
these places besides the card on `/data`; no other screen asks:

- `SyncCloud`, in the header on phones, only while sync is on. Soft when nothing on this device is
  waiting, colorful when changes are `pending`, red after a failure (a tap then opens `/data`, which
  explains it). A tap may come from a screen that is not a safe path, so its sync can end `idle` but
  postponed (step 3 above). Only a new `lastSyncedAt` means it finished.
- The first card of Settings, below its link to `/data`. From the `sm` breakpoint up the header has no room for the cloud, so the
  Settings icon carries a dot instead, for pending changes and failures.
- `BackupReminder` in Activity, after several workouts that are not synced. It opens `/data`, where
  the sync can finish.

## Setup

1. Create a project in the Google Cloud console and enable the Google Drive API.
2. Configure the OAuth consent screen: external, scope `.../auth/drive.appdata`, homepage
   `https://gimlagun.github.io`, privacy link `https://gimlagun.github.io/privacy`, terms link
   `https://gimlagun.github.io/terms`. Publish it, or add test users.
3. Create an OAuth client ID of type "Web application" with the JavaScript origins
   `https://gimlagun.github.io` and `http://localhost:5173`.
4. Local: `VITE_GOOGLE_CLIENT_ID=...` in `.env.local`. Production: the repository **variable**
   `GOOGLE_CLIENT_ID`, read by `deploy.yml`. The ID is public, not a secret.

## Code

| File                                           | Role                                                |
| ---------------------------------------------- | --------------------------------------------------- |
| `src/lib/dataEvents.ts`                        | Tells mounted screens that stored data was replaced |
| `src/lib/syncMerge.ts`                         | Hashing, meta and merging. Pure                     |
| `src/lib/syncState.ts`                         | Persisted state (`gimlagun:sync`)                   |
| `src/lib/googleDrive.ts`                       | Token and Drive REST calls                          |
| `src/lib/sync.ts`                              | The engine and its observable state                 |
| `src/hooks/useSync.ts`, `src/components/sync/` | Interface                                           |

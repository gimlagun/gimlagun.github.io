# Gimlagun sync worker

Small Cloudflare Worker that handles Google OAuth for Gimlagun's Drive sync.

It does **only** auth:

- starts the Google OAuth code + PKCE flow (`/auth/login`)
- exchanges the code for tokens (`/auth/callback`)
- refreshes short-lived access tokens for the app (`/auth/token`)
- logs out / revokes the refresh token (`/auth/logout`)

The browser still talks to Google Drive directly with the access token. Drive
data never passes through this worker.

## What it stores

- `SYNC_KV` pending auth state (short TTL, ~10 minutes).
- `SYNC_KV` session -> Google refresh token (long TTL). The app keeps only an
  opaque session id in memory.

## One-time provisioning

1. Install dependencies:

   ```sh
   cd worker
   npm install
   ```

2. Log in to Cloudflare:

   ```sh
   npx wrangler login
   ```

3. Create the KV namespace (once) and copy the id into `wrangler.toml`:

   ```sh
   npx wrangler kv namespace create SYNC_KV
   npx wrangler kv namespace create SYNC_KV --preview
   ```

   Update the `id` / `preview_id` under `[[kv_namespaces]]` in `wrangler.toml`.
   (The id is not a secret; committing it is fine.)

4. Set Worker secrets:

   ```sh
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```

5. Configure the Google OAuth Web client (Google Cloud console):

   - keep scope `https://www.googleapis.com/auth/drive.appdata`
   - add authorized redirect URIs:
     - `https://<your-worker-domain>/auth/callback`
     - `http://localhost:8787/auth/callback` (local dev)
   - keep the existing JavaScript origins for the web app

6. Deploy:

   ```sh
   npm run deploy
   ```

## GitHub Actions deployment

The workflow `.github/workflows/deploy-worker.yml` deploys the worker on pushes
to `main` that touch `worker/` (or manually via workflow dispatch).

Configure these in the GitHub repository:

- Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- Vars: `SYNC_KV_NAMESPACE_ID` (and optionally `SYNC_KV_PREVIEW_ID`)
- Optional secrets (to sync Google secrets to Cloudflare on deploy):
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

The Cloudflare API token needs permission to edit Workers and KV for the account.

## Local development

```sh
cd worker
cp .dev.vars.example .dev.vars
# fill in GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
npm run dev
```

The worker listens on `http://localhost:8787` by default. Point the app's sync
API base URL at it when wiring the frontend.

## App integration (next step)

The frontend still uses the GIS token model (`src/lib/googleDrive.ts` /
`src/lib/sync.ts`). To use this worker, the app needs to:

- send users to `GET /auth/login?return_to=<app data url>`
- read `session` from the callback URL fragment and keep it in memory
- call `POST /auth/token` to obtain access tokens (silent refresh)
- call `POST /auth/logout` on disconnect

See `docs/cloud-sync.md` for the current sync model.

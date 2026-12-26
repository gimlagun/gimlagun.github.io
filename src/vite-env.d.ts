/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Public OAuth client id of the Google Drive sync. The feature is hidden without it. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
  /** GoatCounter address that receives the anonymous usage counts. Nothing is sent without it. */
  readonly VITE_GOATCOUNTER_URL?: string
}

/** ISO timestamp of the build, injected by Vite's `define`. */
declare const __BUILD_TIME__: string

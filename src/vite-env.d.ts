/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Base URL of the Gimlagun sync worker. Sync is hidden without it. */
  readonly VITE_SYNC_API_URL?: string
  /** GoatCounter address that receives the anonymous usage counts. Nothing is sent without it. */
  readonly VITE_GOATCOUNTER_URL?: string
}

/** ISO timestamp of the build, injected by Vite's `define`. */
declare const __BUILD_TIME__: string

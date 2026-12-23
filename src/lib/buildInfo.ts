/**
 * ISO timestamp of the build, injected by Vite's `define`. It is empty in
 * environments that do not run the app build, so callers can skip showing it.
 */
export const buildTime: string = typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : ''

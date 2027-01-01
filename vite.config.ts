/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { publicPagesPlugin } from './tools/publicPages'

export default defineConfig({
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  plugins: [
    react(),
    publicPagesPlugin(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered from main.tsx with `virtual:pwa-register`, which reloads the
      // page when a new build takes over (the plain injected script does not).
      injectRegister: null,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,webmanifest,woff2}'],
        // Offline, app.html answers for every address: it is index.html without the content of the home.
        // The other pages are only for search engines, link previews and Google's check of who owns the site.
        globIgnores: ['!(app).html', '{library,plans,es,eu}/**/*.html'],
        navigateFallback: '/app.html',
        // Files for search engines, which are not screens of the app.
        navigateFallbackDenylist: [/^\/(sitemap\.xml|robots\.txt|google[^/]*\.html)$/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})

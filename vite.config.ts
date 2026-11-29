/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Relative base so the built app works from any folder or static host.
// `--mode demo` builds a hosted demo without the service worker (for sandboxed
// hosts such as a claude.ai artifact, where service workers are not allowed).
export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'demo' ? { outDir: 'dist-demo' } : undefined,
  plugins: [
    react(),
    mode !== 'demo' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'Sprout — early learning',
        short_name: 'Sprout',
        description: 'Phonics, numbers and mark making for children aged 3 to 5.',
        theme_color: '#3f8f5b',
        background_color: '#fff8e7',
        display: 'fullscreen',
        orientation: 'landscape',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,json}'], maximumFileSizeToCacheInBytes: 12 * 1024 * 1024 },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
}))

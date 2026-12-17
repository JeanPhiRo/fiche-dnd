/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// L'app est servie sur https://jeanphiro.github.io/fiche-dnd/
import { readFileSync } from 'node:fs'

const paquet = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// ESSAI=1 construit la version d'essai, servie sur /fiche-dnd/essai/ avec ses propres données.
const ESSAI = process.env.ESSAI === '1'
const BASE = ESSAI ? '/fiche-dnd/essai/' : '/fiche-dnd/'

export default defineConfig({
  base: BASE,
  define: { __VERSION__: JSON.stringify(paquet.version), __ESSAI__: JSON.stringify(ESSAI) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: ESSAI ? 'Fiche D&D (essai)' : 'Fiche D&D',
        short_name: ESSAI ? 'D&D essai' : 'Fiche D&D',
        description: 'Fiche de personnage D&D 2024, hors ligne.',
        lang: 'fr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7F5F0',
        theme_color: '#F7F5F0',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-masquable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        // L'app installée ne doit jamais répondre à la place de la version d'essai.
        navigateFallbackDenylist: ESSAI ? [] : [/^\/fiche-dnd\/essai\//],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})

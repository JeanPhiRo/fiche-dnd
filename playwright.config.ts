import { defineConfig, devices } from '@playwright/test'

// Parcours de bout en bout, joués sur la version construite (npm run build).
// « android » = Chrome, « iphone » = WebKit, le moteur de Safari (tous les navigateurs iPhone l'utilisent).
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { actionTimeout: 10_000, baseURL: 'http://localhost:4173/fiche-dnd/', trace: 'off', locale: 'fr-BE', timezoneId: 'Europe/Brussels' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/fiche-dnd/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
  ],
})

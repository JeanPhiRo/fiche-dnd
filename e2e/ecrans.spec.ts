import { test, expect } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

test('les cinq onglets s’affichent, sans erreur et accessibles', async ({ page }) => {
  const erreurs = await ouvrir(page)
  for (const nom of ['Combat', 'Fiche', 'Capacités', 'Sorts', 'Sac', 'Plus']) {
    await onglet(page, nom)
    await expect(page.locator('main')).not.toBeEmpty()
    await accessible(page, nom)
  }
  expect(erreurs).toEqual([])
})

test('mode sombre accessible', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  const erreurs = await ouvrir(page)
  for (const nom of ['Combat', 'Fiche', 'Sorts']) { await onglet(page, nom); await accessible(page, `${nom} (sombre)`) }
  expect(erreurs).toEqual([])
})

test('les données restent après un rechargement', async ({ page }) => {
  await ouvrir(page)
  await onglet(page, 'Combat')
  await page.getByRole('button', { name: 'Dégâts' }).click()
  const feuille = page.locator('.feuille')
  await feuille.locator('input').fill('5')
  await feuille.getByRole('button', { name: 'Retirer 5 PV' }).click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500) // l'enregistrement dans IndexedDB est asynchrone
  const jauge = page.locator('button.pv .chiffre-xl')
  const pv = await jauge.innerText()
  await page.reload()
  await expect(page.locator('nav')).toBeVisible()
  await expect(jauge).toHaveText(pv)
})

test('une feuille prend le focus, le garde et le rend à la fermeture', async ({ page }) => {
  await ouvrir(page)
  const tuile = page.getByRole('button', { name: /^CA \d+/ })
  await tuile.focus()
  await page.keyboard.press('Enter')
  const feuille = page.getByRole('dialog')
  await expect(feuille).toBeFocused()
  await expect(feuille).toHaveAccessibleName(/classe d’armure|CA/i)
  for (let i = 0; i < 15; i++) await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('.feuille'))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(feuille).toHaveCount(0)
  await expect(tuile).toBeFocused()
})

test('un jet de dé est annoncé aux lecteurs d’écran', async ({ page }) => {
  await ouvrir(page)
  await page.locator('.ligne', { hasText: 'Javeline' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: /Lancer/ }).first().click()
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: /Javeline.*: \d+/ })).toHaveCount(1)
})

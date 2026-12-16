import { test, expect } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

test('les cinq onglets s’affichent, sans erreur et accessibles', async ({ page }) => {
  const erreurs = await ouvrir(page)
  for (const nom of ['Combat', 'Fiche', 'Sorts', 'Sac', 'Plus']) {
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

import { test, expect, type Page } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

const continuer = (page: Page) => page.getByRole('button', { name: 'Continuer' }).first().click()

test('créer un clerc niveau 1 de bout en bout', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await onglet(page, 'Plus')
  await page.getByText('Mes personnages', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Créer un personnage' }).click()

  // 1. Classe
  await page.locator('.carte-option', { hasText: 'Clerc' }).first().click()
  await accessible(page, 'création : classe')
  await continuer(page)
  // 2. Origine : historique puis espèce
  await page.locator('.carte-option', { hasText: 'Acolyte' }).first().click()
  await page.locator('.puces-choix').nth(0).locator('.puce-choix', { hasText: 'Sagesse' }).click()
  await page.locator('.puces-choix').nth(1).locator('.puce-choix', { hasText: 'Charisme' }).click()
  await page.getByRole('button', { name: 'Choisir l’espèce' }).click()
  await page.locator('.carte-option', { hasText: 'Nain' }).first().click()
  await accessible(page, 'création : origine')
  await continuer(page)
  // 3. Caractéristiques : 27 points (tout à 8 suffit pour continuer)
  await page.getByRole('radio', { name: '27 points' }).click()
  await accessible(page, 'création : caractéristiques')
  await continuer(page)
  // 4. Choix
  // Chaque bloc « 0 / N » : on coche les N premières puces libres (dans l'ordre affiché, les blocs se mettent à jour).
  // Les choix sont rangés en onglets (Capacités, Maîtrises, Sorts, Équipement) : on les parcourt tous.
  const sections = page.getByRole('radiogroup', { name: 'Sections' }).getByRole('radio')
  for (let s = 0; s < Math.max(1, await sections.count()); s++) {
    if (await sections.count()) await sections.nth(s).click()
    const blocs = page.locator('.bloc-choix')
    for (let i = 0; i < await blocs.count(); i++) {
      const bloc = blocs.nth(i)
      const n = Number((await bloc.innerText()).match(/0 \/ (\d+)/)?.[1] ?? 0)
      for (let k = 0; k < n; k++) await bloc.locator('.puce-choix.puce-libre').first().click()
    }
  }
  if (await sections.count()) await page.getByRole('radio', { name: /^Équipement/ }).click()
  for (const titre of ['Équipement de clerc', 'Équipement (Acolyte)'])
    await page.locator('section.carte', { hasText: titre }).locator('.carte-option').first().click()
  await accessible(page, 'création : choix')
  await continuer(page)
  // 5. Détails
  await page.getByLabel('Nom').fill('Ysolde')
  await accessible(page, 'création : détails')
  await continuer(page)
  // Récapitulatif
  await accessible(page, 'création : récapitulatif')
  await page.getByRole('button', { name: 'Créer Ysolde' }).first().click()
  await expect(page.locator('.entete h1')).toHaveText('Ysolde')
  await onglet(page, 'Sorts')
  await page.getByRole('radio', { name: 'Niv. 1', exact: true }).click()
  await expect(page.getByText(/\d+ préparés/)).toBeVisible()
  await accessible(page, 'Sorts du nouveau clerc')
  // Le personnage est bien enregistré
  await page.waitForTimeout(500)
  await page.reload()
  await expect(page.locator('.entete h1')).toHaveText('Ysolde')
  expect(erreurs).toEqual([])
})

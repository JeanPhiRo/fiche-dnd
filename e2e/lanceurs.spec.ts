import { test, expect, type Page } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

const continuer = (page: Page) => page.getByRole('button', { name: 'Continuer' }).first().click()

// Lot 8a : création d'un lanceur (même parcours que les martiaux) de bout en bout (choix remplis dans l'ordre, première option d'équipement).
async function creer(page: Page, classe: string, historique: string, plus2: string, plus1: string, espece: string, nom: string, equipement: string) {
  await onglet(page, 'Plus')
  await page.getByText('Mes personnages', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Créer un personnage' }).click()
  await page.locator('.carte-option', { hasText: classe }).first().click()
  await continuer(page)
  await page.locator('.carte-option', { hasText: historique }).first().click()
  await page.locator('.puces-choix').nth(0).locator('.puce-choix', { hasText: plus2 }).click()
  await page.locator('.puces-choix').nth(1).locator('.puce-choix', { hasText: plus1 }).click()
  await page.getByRole('button', { name: 'Choisir l’espèce' }).click()
  await page.locator('.carte-option', { hasText: espece }).first().click()
  await continuer(page)
  await page.getByRole('radio', { name: 'Tableau standard' }).click().catch(() => {})
  await page.getByRole('radio', { name: '27 points' }).click()
  await continuer(page)
  const blocs = page.locator('.bloc-choix')
  for (let i = 0; i < await blocs.count(); i++) {
    const bloc = blocs.nth(i)
    const n = Number((await bloc.innerText()).match(/0 \/ (\d+)/)?.[1] ?? 0)
    for (let k = 0; k < n; k++) await bloc.locator('.puce-choix.puce-libre').first().click()
  }
  for (const titre of [equipement, `Équipement (${historique})`])
    await page.locator('section.carte', { hasText: titre }).locator('.carte-option').first().click()
  await accessible(page, `création : choix (${classe})`)
  await continuer(page)
  await page.getByLabel('Nom').fill(nom)
  await continuer(page)
  await page.getByRole('button', { name: `Créer ${nom}` }).first().click()
  await expect(page.locator('.entete h1')).toHaveText(nom)
}

test('paladin : imposition des mains sur Combat, sorts préparés', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Paladin', 'Soldat', 'Force', 'Constitution', 'Nain', 'Aubin', 'Équipement de paladin')
  await page.locator('.ressource', { hasText: 'Imposition des mains' }).first().click()
  await page.getByRole('button', { name: 'Utiliser', exact: true }).click()
  await expect(page.getByText('Une utilisation dépensée.')).toBeVisible()
  await accessible(page, 'feuille Imposition des mains')
  await page.keyboard.press('Escape')
  await onglet(page, 'Sorts')
  await expect(page.getByText('Niv. 1').first()).toBeVisible()
  expect(erreurs).toEqual([])
})

test('rôdeur : Marque du chasseur toujours préparée', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Rôdeur', 'Criminel', 'Dextérité', 'Constitution', 'Halfelin', 'Vesna', 'Équipement de rôdeur')
  await expect(page.locator('.ressource', { hasText: 'Ennemi juré' })).toBeVisible()
  await onglet(page, 'Sorts')
  await expect(page.getByText('Marque du chasseur').first()).toBeVisible()
  await accessible(page, 'sorts du rôdeur')
  expect(erreurs).toEqual([])
})

test('druide : Ordre primitif, Communication avec les animaux', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Druide', 'Sage', 'Sagesse', 'Constitution', 'Nain', 'Orla', 'Équipement de druide')
  await onglet(page, 'Sorts')
  await page.getByRole('radio', { name: 'Niv. 1' }).click()
  await expect(page.getByText('Communication avec les animaux').first()).toBeVisible()
  expect(erreurs).toEqual([])
})

test('barde : Inspiration bardique sur Combat, Touche-à-tout plus tard', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Barde', 'Acolyte', 'Charisme', 'Sagesse', 'Halfelin', 'Mélo', 'Équipement de barde')
  await page.locator('.ressource', { hasText: 'Inspiration bardique' }).first().click()
  await expect(page.getByText('Action bonus', { exact: false }).first()).toBeVisible()
  await accessible(page, 'feuille Inspiration bardique')
  expect(erreurs).toEqual([])
})

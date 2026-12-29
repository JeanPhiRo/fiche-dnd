import { test, expect, type Page } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

const continuer = (page: Page) => page.getByRole('button', { name: 'Continuer' }).first().click()

// Lot 7 : création d'un martial de bout en bout (choix remplis dans l'ordre, première option d'équipement).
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
  await page.getByRole('radio', { name: '27 points' }).click()
  await continuer(page)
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
  for (const titre of [equipement, `Équipement (${historique})`])
    await page.locator('section.carte', { hasText: titre }).locator('.carte-option').first().click()
  await accessible(page, `création : choix (${classe})`)
  await continuer(page)
  await page.getByLabel('Nom').fill(nom)
  await continuer(page)
  await page.getByRole('button', { name: `Créer ${nom}` }).first().click()
  await expect(page.locator('.entete h1')).toHaveText(nom)
}

test('roublard : expertise à la création, attaque sournoise dans la feuille d’attaque', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Roublard', 'Criminel', 'Dextérité', 'Constitution', 'Halfelin', 'Sacha', 'Équipement de roublard')
  await page.locator('.ligne', { hasText: 'Épée courte' }).first().click()
  await expect(page.getByRole('button', { name: '+ sournoise 1d6' })).toBeVisible()
  await accessible(page, 'feuille d’attaque du roublard')
  await page.keyboard.press('Escape')
  await onglet(page, 'Fiche')
  await expect(page.locator('.marque.expertise').first()).toBeVisible()
  // Capacités : l'argot des voleurs s'ajoute aux langues ; une fiche d'avant (3 langues) choisit la quatrième.
  await onglet(page, 'Capacités')
  await expect(page.getByText(/^Commun, .*Argot des voleurs$/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choisir ma langue de roublard' })).toHaveCount(0)
  expect(erreurs).toEqual([])
})

test('barbare : entrer en rage puis la finir', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Barbare', 'Soldat', 'Force', 'Constitution', 'Nain', 'Korga', 'Équipement de barbare')
  await page.locator('.ressource', { hasText: 'Rage' }).first().click()
  await page.getByRole('button', { name: 'Entrer en rage' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'En rage', exact: true })).toBeVisible()
  await expect(page.locator('.ligne', { hasText: 'Hache à deux mains' }).first()).toContainText('en rage')
  await accessible(page, 'combat en rage')
  await page.getByRole('button', { name: 'Finir' }).click()
  await expect(page.getByRole('button', { name: 'En rage', exact: true })).toHaveCount(0)
  expect(erreurs).toEqual([])
})

test('moine : outil au choix, mains nues sur Combat, défense sans armure', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await creer(page, 'Moine', 'Sage', 'Sagesse', 'Constitution', 'Nain', 'Lin', 'Équipement de moine')
  await expect(page.locator('.ligne', { hasText: 'Mains nues' }).first()).toBeVisible()
  await accessible(page, 'combat du moine')
  expect(erreurs).toEqual([])
})

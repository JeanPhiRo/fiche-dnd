import { test, expect, type Page } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

const continuer = (page: Page) => page.getByRole('button', { name: 'Continuer' }).first().click()

test('monter Demir au niveau 4 puis annuler', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.locator('.niveau-bloc').click()
  await accessible(page, 'feuille Expérience')
  await page.getByLabel('XP gagnés').fill('1800')
  await page.getByRole('button', { name: 'Ajouter' }).click()
  await page.getByRole('button', { name: /Monter au niveau 4/ }).click()
  await page.getByRole('button', { name: 'Commencer' }).click()
  // Lot 9 : Demir peut se multiclasser, l'étape « Classe » vient en tête ; il continue sa classe de clerc.
  await accessible(page, 'montée : classe')
  await continuer(page)
  await accessible(page, 'montée : PV')
  await continuer(page)
  await page.locator('.carte-option', { hasText: 'Amélioration' }).click()
  await page.locator('.puce-choix', { hasText: 'Sagesse' }).first().click()
  await accessible(page, 'montée : amélioration')
  await continuer(page)
  const blocs = page.locator('.bloc-choix')
  for (let i = 0; i < await blocs.count(); i++) {
    const n = Number((await blocs.nth(i).innerText()).match(/0 \/ (\d+)/)?.[1] ?? 0)
    for (let k = 0; k < n; k++) await blocs.nth(i).locator('.puce-choix.puce-libre').first().click()
  }
  await accessible(page, 'montée : sorts')
  await continuer(page)
  await accessible(page, 'montée : récapitulatif')
  await page.getByRole('button', { name: /Valider le niveau 4/ }).first().click()
  await expect(page.locator('.entete-identite')).toContainText('Clerc 4 · Domaine de la Vie')

  // Annuler depuis Mes personnages
  await onglet(page, 'Plus')
  await page.getByText('Mes personnages', { exact: true }).first().click()
  await accessible(page, 'Mes personnages')
  await page.getByRole('button', { name: 'Actions pour Demir' }).click()
  await page.getByText(/Annuler la montée au niveau 4/).click()
  await page.getByRole('button', { name: 'Revenir au niveau 3' }).click()
  await onglet(page, 'Combat')
  await expect(page.locator('.entete-identite')).toContainText('Clerc 3 · Domaine de la Vie')
  expect(erreurs).toEqual([])
})

test('dégâts, soins, sort lancé et repos long', async ({ page }) => {
  const erreurs = await ouvrir(page)
  const pv = page.locator('button.pv .chiffre-xl')
  await page.getByRole('button', { name: 'Dégâts' }).click()
  await accessible(page, 'feuille PV')
  await page.getByLabel('Nombre de points de vie').fill('10')
  await page.getByRole('button', { name: /Retirer 10/ }).click()
  await page.keyboard.press('Escape')
  await expect(pv).toHaveText('7')
  await onglet(page, 'Sorts')
  await page.getByRole('radio', { name: 'Niv. 1', exact: true }).click()
  await page.getByText('Soins', { exact: true }).first().click()
  await accessible(page, 'feuille de sort')
  await page.getByRole('button', { name: /Lancer \(emplacement niv. 1\)/ }).click()
  await page.keyboard.press('Escape')
  await onglet(page, 'Plus')
  await page.getByText('Repos', { exact: true }).click()
  await accessible(page, 'Repos')
  await page.getByRole('button', { name: 'Commencer' }).nth(1).click()
  await page.getByRole('button', { name: 'Terminer le repos long' }).click()
  await onglet(page, 'Combat')
  await expect(pv).toHaveText('24')
  expect(erreurs).toEqual([])
})

test('exporter puis réimporter un personnage', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await onglet(page, 'Plus')
  await page.getByText('Mes personnages', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Actions pour Demir' }).click()
  await accessible(page, 'menu d’un personnage')
  const [telechargement] = await Promise.all([page.waitForEvent('download'), page.getByText('Exporter Demir').click()])
  const fichier = await telechargement.path()
  await page.locator('input[type=file]').first().setInputFiles(fichier)
  await expect(page.getByText('Demir existe déjà dans l’app.')).toBeVisible()
  await accessible(page, 'import : doublon')
  await page.getByRole('button', { name: 'Garder les deux' }).click()
  await expect(page.getByText('Demir (import)', { exact: true })).toBeVisible()
  expect(erreurs).toEqual([])
})

// Lot 9 : multiclassage (maquettes 21). Demir Clerc 3 → Paladin 1 : deux incantations, dés de vie d8 et d10.
test('multiclasser Demir en paladin', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.locator('.niveau-bloc').click()
  await page.getByLabel('XP gagnés').fill('1800')
  await page.getByRole('button', { name: 'Ajouter' }).click()
  await page.getByRole('button', { name: /Monter au niveau 4/ }).click()
  await page.getByRole('button', { name: 'Commencer' }).click()
  await page.locator('.carte-option', { hasText: 'Paladin (nouvelle classe)' }).click()
  await expect(page.getByText('Pas encore possible')).toBeVisible()
  await accessible(page, 'montée : classe paladin')
  await continuer(page)
  await continuer(page) // PV : moyenne du d10
  const remplir = async () => {
    const blocs = page.locator('.bloc-choix')
    for (let i = 0; i < await blocs.count(); i++) {
      const n = Number((await blocs.nth(i).innerText()).match(/0 \/ (\d+)/)?.[1] ?? 0)
      for (let k = 0; k < n; k++) await blocs.nth(i).locator('.puce-choix.puce-libre').first().click()
    }
  }
  await remplir() // bottes d'arme
  await continuer(page)
  await remplir() // sorts de paladin
  await continuer(page)
  await accessible(page, 'montée multiclassée : récapitulatif')
  await expect(page.getByText(/Nouvelle classe : Paladin/)).toBeVisible()
  await page.getByRole('button', { name: /Valider le niveau 4/ }).first().click()
  await expect(page.locator('.entete-identite')).toContainText('Paladin 1')
  await expect(page.getByText('Dés de vie (d10)')).toBeVisible()
  await onglet(page, 'Sorts')
  await expect(page.locator('.carte-incantation')).toHaveCount(2)
  await accessible(page, 'Sorts multiclassé')
  expect(erreurs).toEqual([])
})

// RM28 : Entravé et Invisible règlent le lanceur ; un avantage et un désavantage s'annulent.
test('les états règlent le lanceur de d20', async ({ page }) => {
  const erreurs = await ouvrir(page)
  const basculer = async (...noms: string[]) => {
    await onglet(page, 'Combat')
    await page.locator('.puce-ajout').click()
    for (const n of noms) await page.locator('.puce-choix', { hasText: n }).click()
    await page.keyboard.press('Escape')
  }
  const mode = (nom: string) => page.getByRole('radiogroup', { name: 'Mode du jet' }).getByRole('radio', { name: nom, exact: true, checked: true })

  await basculer('Invisible')
  await expect(page.locator('.badge-av').first()).toBeVisible()
  await accessible(page, 'Combat, Invisible')
  await page.getByText('Initiative', { exact: true }).click()
  await expect(mode('Avantage')).toBeVisible()
  await expect(page.getByText('Avantage : Invisible.')).toBeVisible()
  await accessible(page, 'Initiative, Invisible')
  await page.keyboard.press('Escape')

  await basculer('Entravé')
  await expect(page.locator('.badge-av, .badge-desav')).toHaveCount(0)
  await onglet(page, 'Fiche')
  await page.locator('button.carac', { hasText: /dex/i }).click()
  await page.getByRole('radio', { name: /^Sauvegarde/ }).click()
  await expect(mode('Désavantage')).toBeVisible()
  await expect(page.getByText('Désavantage : Entravé.')).toBeVisible()
  await page.keyboard.press('Escape')

  await basculer('Empoisonné')
  await page.getByText('Initiative', { exact: true }).click()
  await expect(mode('Normal')).toBeVisible()
  await expect(page.getByText('Les deux s’annulent : jet normal.')).toBeVisible()
  expect(erreurs).toEqual([])
})

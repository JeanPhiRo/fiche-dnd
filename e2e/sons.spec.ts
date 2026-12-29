import { test, expect, type Page } from '@playwright/test'
import { ouvrir, onglet, accessible } from './outils'

// Les sons sont fabriqués en Web Audio : on note la première fréquence de chaque note, et on choisit la face du d20.
const FANFARE = 392, TROMBONE = 294
async function preparer(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { face: number; notes: number[] }
    w.face = 10; w.notes = []
    const vrai = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = ((t: Uint32Array) => { if (t instanceof Uint32Array && t.length === 1) { t[0] = w.face - 1; return t } return vrai(t) }) as typeof crypto.getRandomValues
    const debut = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (this: OscillatorNode, t?: number) { w.notes.push(this.frequency.value); debut.call(this, t) }
    const rampe = AudioParam.prototype.linearRampToValueAtTime
    AudioParam.prototype.linearRampToValueAtTime = function (this: AudioParam, v: number, t: number) { w.notes.push(v); return rampe.call(this, v, t) }
  })
}
const face = (page: Page, n: number) => page.evaluate((f) => { const w = window as unknown as { face: number; notes: number[] }; w.face = f; w.notes = [] }, n)
const joue = (page: Page) => page.evaluate(([f, t]) => {
  const n = (window as unknown as { notes: number[] }).notes.map(Math.round)
  return n.includes(f) ? 'fanfare' : n.includes(t) ? 'trombone' : 'rien'
}, [FANFARE, TROMBONE])

async function reglages(page: Page) {
  await onglet(page, 'Plus')
  await page.getByText('Réglages', { exact: true }).first().click()
}
async function lancer(page: Page, n: number) {
  await face(page, n)
  await page.getByRole('button', { name: /^(Lancer le d20|Relancer)/ }).click()
  await expect(page.locator('.de-jete.pose')).toHaveText(String(n))
  await page.waitForTimeout(100)
}

const ouvrirAttaque = (page: Page) => page.locator('.ligne', { hasText: 'Javeline' }).first().click()

test('attaque, 20 naturel : fanfare ; 1 naturel : trombone ; chacun son interrupteur', async ({ page }) => {
  await preparer(page)
  const erreurs = await ouvrir(page)
  await onglet(page, 'Combat')
  await ouvrirAttaque(page)
  await lancer(page, 1); expect(await joue(page)).toBe('trombone')
  await lancer(page, 20); expect(await joue(page)).toBe('fanfare')
  await lancer(page, 10); expect(await joue(page)).toBe('rien')
  await page.keyboard.press('Escape')
  await reglages(page)
  await accessible(page, 'réglages des sons')
  const un = page.getByRole('switch', { name: /Son du 1 naturel/ })
  await un.click(); await un.click()
  expect(await joue(page)).toBe('trombone') // rallumer fait entendre le son
  await un.click()
  await expect(page.getByRole('switch', { name: /Son du 20 naturel/ })).toBeChecked()
  await page.waitForTimeout(500) // l'enregistrement dans IndexedDB est asynchrone
  await page.reload()
  await onglet(page, 'Combat')
  await ouvrirAttaque(page)
  await lancer(page, 1); expect(await joue(page)).toBe('rien')
  await lancer(page, 20); expect(await joue(page)).toBe('fanfare')
  expect(erreurs).toEqual([])
})

test('aucun son hors attaque : initiative, lanceur libre, jet contre la mort', async ({ page }) => {
  await preparer(page)
  await ouvrir(page)
  await onglet(page, 'Combat')
  await page.getByText('Initiative', { exact: true }).first().click()
  for (const n of [1, 20]) { await lancer(page, n); expect(await joue(page)).toBe('rien') }
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Lanceur de dés' }).click()
  await face(page, 1)
  await page.getByRole('button', { name: /^Lancer 1?d20/ }).click()
  await expect(page.locator('.de-jete.pose')).toHaveText('1')
  await page.waitForTimeout(100)
  expect(await joue(page)).toBe('rien')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Dégâts' }).click()
  await page.locator('.feuille input').fill('100')
  await page.getByRole('button', { name: 'Retirer 100 PV' }).click()
  await face(page, 1)
  await page.getByRole('button', { name: 'Lancer un jet contre la mort' }).click()
  await page.waitForTimeout(200)
  expect(await joue(page)).toBe('rien')
})

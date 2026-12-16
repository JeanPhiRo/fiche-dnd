import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

/** Ouvre l'app (Demir est préchargé sur une base neuve) et relève toute erreur JavaScript. */
export async function ouvrir(page: Page): Promise<string[]> {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.goto('./')
  await expect(page.locator('nav')).toBeVisible()
  return erreurs
}

export async function onglet(page: Page, nom: string) {
  await page.locator('nav').getByText(nom, { exact: true }).click()
}

/** Contrôle d'accessibilité automatique (WCAG 2.1 AA) sur ce qui est affiché. */
export async function accessible(page: Page, ou: string) {
  // Attendre la fin des animations (une feuille qui monte fausse les couleurs mesurées).
  await page.waitForTimeout(100)
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  await page.addScriptTag({ content: axe })
  const fautes = await page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: (d: Document, o: object) => Promise<{ violations: { id: string; nodes: { target: string[]; any: { message: string }[] }[] }[] }> } })
      .axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    return r.violations.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + (v.id === 'color-contrast' ? ' [' + n.any[0]?.message + ']' : '')).join(' | ')}`)
  })
  expect(fautes, `accessibilité : ${ou}`).toEqual([])
}

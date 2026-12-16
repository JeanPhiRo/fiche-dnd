import { describe, expect, it } from 'vitest'
// Mise en forme des textes (2026-12-16) : **…** = gras, passage à la ligne avant (sauf en tête).
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { misEnForme } from '../src/composants/TexteMisEnForme'
describe('Textes mis en forme', () => {
  const html = (t: string) => renderToStaticMarkup(createElement(Fragment, null, misEnForme(t)))
  it('texte sans gras inchangé', () => expect(html('Rien de spécial.')).toBe('Rien de spécial.'))
  it('gras en tête sans saut de ligne', () => expect(html('**Protecteur.** Combattant.')).toBe('<b class="intertitre">Protecteur.</b> Combattant.'))
  it('gras au milieu : saut de ligne avant, espace retiré', () =>
    expect(html('Au choix. **Protecteur.** Armes. **Thaumaturge.** Sort.')).toBe('Au choix.\n<b class="intertitre">Protecteur.</b> Armes.\n<b class="intertitre">Thaumaturge.</b> Sort.'))
  it('pas de double saut si déjà à la ligne', () => expect(html('Intro.\n**Titre.** Suite')).toBe('Intro.\n<b class="intertitre">Titre.</b> Suite'))
  it('astérisques seuls laissés tels quels', () => expect(html('Note * isolée')).toBe('Note * isolée'))
})

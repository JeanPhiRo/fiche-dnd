// Retour JeanPhi du 2026-12-18 : un état qui en entraîne un autre.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { appliquerEtat, effetsEtats, etatsInclus, retirerEtat } from '../src/regles/etats'

const demir = { ...DEMIR, etats: [] as string[] }

describe('états inclus et ajoutés', () => {
  it('Paralysé inclut Neutralisé sans l’enregistrer, et il part avec lui', () => {
    const p = appliquerEtat(demir, 'paralyse')
    expect(p.etats).toEqual(['paralyse'])
    expect(etatsInclus(p)).toEqual({ neutralise: ['paralyse'] })
    expect(effetsEtats(p).neutralise).toEqual(['paralyse'])
    expect(etatsInclus(retirerEtat(p, 'paralyse'))).toEqual({})
  })
  it('deux états qui incluent Neutralisé sont tous deux cités', () => {
    const p = appliquerEtat(appliquerEtat(demir, 'etourdi'), 'petrifie')
    expect(etatsInclus(p)).toEqual({ neutralise: ['etourdi', 'petrifie'] })
  })
  it('Neutralisé coché à la main reste après Paralysé', () => {
    const p = retirerEtat(appliquerEtat(appliquerEtat(demir, 'neutralise'), 'paralyse'), 'paralyse')
    expect(p.etats).toEqual(['neutralise'])
    expect(etatsInclus(appliquerEtat(p, 'paralyse'))).toEqual({})
  })
  it('Inconscient coche À terre, qui reste au réveil', () => {
    const p = appliquerEtat(demir, 'inconscient')
    expect(p.etats).toEqual(['inconscient', 'a-terre'])
    expect(etatsInclus(p)).toEqual({ neutralise: ['inconscient'] })
    expect(retirerEtat(p, 'inconscient').etats).toEqual(['a-terre'])
  })
  it('Inconscient ne double pas un À terre déjà coché', () => {
    const p = appliquerEtat(appliquerEtat(demir, 'a-terre'), 'inconscient')
    expect(p.etats).toEqual(['a-terre', 'inconscient'])
  })
})

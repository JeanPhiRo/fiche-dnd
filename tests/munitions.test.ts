// Retour JeanPhi du 2026-12-21 : munitions des armes à distance, comptées dans le Sac.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { arme } from '../src/referentiel'
import { ligneArme } from '../src/regles/combat'
import { changerMunitions, nombreMunitions, typeMunitions } from '../src/regles/munitions'

describe('munitions', () => {
  it('le type vient de la propriété Munitions de l’arme', () => {
    expect(typeMunitions(arme('arc-long')!)).toBe('flèches')
    expect(typeMunitions(arme('arbalete-legere')!)).toBe('carreaux')
    expect(typeMunitions(arme('fronde')!)).toBe('billes')
    expect(typeMunitions(arme('masse-d-armes')!)).toBeUndefined()
  })
  it('crée l’objet du Sac au premier réglage, puis le met à jour', () => {
    const p1 = changerMunitions(DEMIR, 'flèches', 20)
    expect(nombreMunitions(p1, 'flèches')).toBe(20)
    expect(p1.objets.filter((o) => o.nom === 'Flèches')).toHaveLength(1)
    const p2 = changerMunitions(p1, 'flèches', 19)
    expect(nombreMunitions(p2, 'flèches')).toBe(19)
    expect(p2.objets).toHaveLength(p1.objets.length)
  })
  it('retrouve des munitions venues de l’équipement de départ (« Billes de fronde »)', () => {
    const p = { ...DEMIR, objets: [...DEMIR.objets, { id: 'oz', ref: null, nom: 'Billes de fronde', quantite: 20, place: 'sac' as const, poidsKg: 0.0375 }] }
    expect(nombreMunitions(p, 'billes')).toBe(20)
  })
  it('la ligne de l’arme affiche le nombre de munitions', () => {
    const p = changerMunitions(DEMIR, 'carreaux', 12)
    const l = ligneArme(p, 'ox', arme('arbalete-legere')!)
    expect(l.munitions).toBe('carreaux')
    expect(l.sous).toContain('12 carreaux')
  })
})

// RM68 (2026-12-19) : campagnes du personnage, niveaux de début et de fin.
import { describe, expect, it } from 'vitest'
import { libelleNiveaux, participations, participationsTriees, quitterCampagne, rejoindreCampagne, reprendreCampagne, terminerCampagne } from '../src/regles/journal'

const perso = (niveau: number, campagne: string | null = null) => ({ campagne, niveaux: [{ niveau }] })

describe('campagnes du personnage', () => {
  it('une ancienne fiche garde sa campagne, en cours, commencée au niveau actuel', () => {
    expect(participations(perso(3, 'c1'))).toEqual([{ id: 'c1', niveauDebut: 3, niveauFin: null }])
    expect(participations(perso(3))).toEqual([])
  })
  it('rejoindre, terminer, reprendre, quitter', () => {
    let p = rejoindreCampagne(perso(2), 'c1')
    expect(p.campagne).toBe('c1')
    p = rejoindreCampagne({ ...p, niveaux: [{ niveau: 4 }] }, 'c2')
    expect(participations(p).map((x) => x.niveauDebut)).toEqual([2, 4])
    p = terminerCampagne({ ...p, niveaux: [{ niveau: 5 }] }, 'c1')
    expect(participations(p)[0]).toEqual({ id: 'c1', niveauDebut: 2, niveauFin: 5 })
    expect(p.campagne).toBe('c2')
    expect(participationsTriees(p).map((x) => x.id)).toEqual(['c2', 'c1'])
    p = reprendreCampagne(p, 'c1')
    expect(participations(p)[0].niveauFin).toBeNull()
    p = quitterCampagne(quitterCampagne(p, 'c1'), 'c2')
    expect(p.campagne).toBeNull()
    expect(rejoindreCampagne(p, 'c2')).not.toBe(p)
  })
  it('libellé des niveaux', () => {
    expect(libelleNiveaux({ id: 'c', niveauDebut: 3, niveauFin: null })).toBe('Commencée au niveau 3 · en cours')
    expect(libelleNiveaux({ id: 'c', niveauDebut: 1, niveauFin: 5 })).toBe('Niveaux 1 → 5')
  })
})

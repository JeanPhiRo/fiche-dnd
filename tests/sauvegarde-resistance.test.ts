// Retour JeanPhi du 2026-12-18 : détail d'un jet de sauvegarde (objets magiques nommés) et résistances avec leur source.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { detailSauvegarde, sauvegardes } from '../src/regles/caracteristiques'
import { resistancesDetaillees } from '../src/regles/effets'

const avecAnneau = (place: 'equipe' | 'sac') => ({
  ...DEMIR,
  objets: [...DEMIR.objets, { id: 'anneau', nom: 'Anneau de protection', quantite: 1, poidsKg: 0, place,
    magie: { sauvegardes: { sag: 1, con: 1 }, resistances: ['feu'] } }],
}) as typeof DEMIR

describe('Sauvegarde détaillée', () => {
  it('modificateur, maîtrise et objet équipé, dont la somme fait le bonus', () => {
    const p = avecAnneau('equipe')
    const d = detailSauvegarde(p, 'sag')
    expect(d).toEqual([{ libelle: 'Modificateur de Sagesse', valeur: 3 }, { libelle: 'Maîtrise', valeur: 2 }, { libelle: 'Anneau de protection', valeur: 1 }])
    expect(d.reduce((t, l) => t + l.valeur, 0)).toBe(sauvegardes(p).sag.bonus)
  })
  it('un objet rangé dans le sac ne compte pas', () => expect(detailSauvegarde(avecAnneau('sac'), 'sag').map((l) => l.libelle)).not.toContain('Anneau de protection'))
})

describe('Résistances avec leur source', () => {
  it('l’objet équipé donne la résistance au feu', () =>
    expect(resistancesDetaillees(avecAnneau('equipe'))).toContainEqual({ degats: 'feu', sources: [{ nom: 'Anneau de protection', type: 'objet' }] }))
  it('rien quand l’objet est dans le sac', () => expect(resistancesDetaillees(avecAnneau('sac')).some((r) => r.degats === 'feu')).toBe(false))
})

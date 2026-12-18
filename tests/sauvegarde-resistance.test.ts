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

describe('Épingle et place d’une arme (retour du 2026-12-18)', async () => {
  const { basculerEpingle, rangerObjet } = await import('../src/regles/combat')
  const o4 = (p: typeof DEMIR) => p.objets.find((o) => o.id === 'o4')!
  it('désépingler range dans le sac, épingler équipe', () => {
    const id = 'arme:o4'
    const pin = DEMIR.favoris.epingles.includes(id) ? DEMIR : basculerEpingle(DEMIR, id)
    expect(o4(pin).place).toBe('equipe')
    const sans = basculerEpingle(pin, id)
    expect(sans.favoris.epingles).not.toContain(id)
    expect(o4(sans).place).toBe('sac')
    expect(o4(basculerEpingle(sans, id)).place).toBe('equipe')
  })
  it('ranger dans le sac retire l’épingle', () => {
    const pin = DEMIR.favoris.epingles.includes('arme:o4') ? DEMIR : basculerEpingle(DEMIR, 'arme:o4')
    expect(rangerObjet(pin, 'o4', 'sac').favoris.epingles).not.toContain('arme:o4')
  })
  it('équiper épingle (une seule fois)', () => {
    const range = rangerObjet(DEMIR, 'o4', 'sac')
    const equipe = rangerObjet(rangerObjet(range, 'o4', 'equipe'), 'o4', 'equipe')
    expect(equipe.favoris.epingles.filter((x) => x === 'arme:o4')).toHaveLength(1)
  })
})

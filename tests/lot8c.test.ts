// Lot 8c : petits ajouts du moteur pour les sous-classes du pack privé. Sous-classes INVENTÉES : aucun contenu de livre dans le dépôt.
import { describe, expect, it } from 'vitest'
import { fusionner } from '../src/referentiel/fusion'
import { besoinsMontee, choixVide, manqueMontee } from '../src/regles/montee'
import { classeArmure } from '../src/regles/defense'
import { visionDansLeNoir } from '../src/regles/liste-capacites'
import { CODES } from '../src/regles/codes'
import { YSOLDE } from './persos/arcanes'
import { MELO } from './persos/lanceurs'

fusionner({ sousClasses: [
  { id: 'test-mirage', classe: 'magicien', nom: 'Test Mirage', aptitudes: [{ id: 'mirage-erudit', nom: 'Mirage érudit', niveau: 3, effets: [{ type: 'special', code: 'erudit-illusion' }] }] },
  { id: 'test-ballet', classe: 'barde', nom: 'Test Ballet', aptitudes: [
    { id: 'pas-legers', nom: 'Pas légers', niveau: 3, effets: [{ type: 'special', code: 'defense-sans-armure-cha-sans-bouclier' }, { type: 'bonus', cible: 'vision-dans-le-noir', valeur: 18 }] }] },
] } as never, {}, 'pack')
const a = (p: any, n: number, sc: string) => ({ ...p, niveaux: [{ ...p.niveaux[0], niveau: n, sousClasse: sc, pvGagnes: Array(n).fill(4) }] })

describe('Lot 8c', () => {
  it('les nouveaux codes sont déclarés', () => {
    for (const c of ['erudit-abjuration', 'erudit-divination', 'erudit-illusion', 'defense-sans-armure-cha-sans-bouclier']) expect(CODES[c], c).toBeTruthy()
  })
  it('« érudit » d’une autre école : 2 sorts d’Illusion en plus au niveau 3, vérifiés à la montée', () => {
    const deux = { ...a(YSOLDE, 2, 'test-mirage'), niveaux: [{ ...YSOLDE.niveaux[0], niveau: 2, sousClasse: undefined, pvGagnes: [6, 4] }] }
    const b = besoinsMontee(deux as never, { sousClasse: 'test-mirage' })
    expect(b.grimoire).toMatchObject({ nombre: 4, evocation: 2, ecole: 'Illusion' })
    const ch = { ...choixVide(), pv: { mode: 'moyenne' as const, valeur: 4 }, sousClasse: 'test-mirage', grimoire: ['rayon-ardent', 'fracassement', 'flou', 'toile-d-araignee'] }
    expect(manqueMontee(deux as never, b, 'sorts', ch)).toMatch(/d’Illusion/)
  })
  it('défense sans armure au Charisme, perdue avec un bouclier', () => {
    const nu = a({ ...MELO, objets: [] }, 3, 'test-ballet')
    expect(classeArmure(nu).lignes.map((l) => l.libelle)).toEqual(['Défense sans armure', 'Dextérité', 'Charisme'])
    const bouclier = a({ ...MELO, objets: [{ id: 'b', ref: 'bouclier', nom: 'Bouclier', quantite: 1, place: 'equipe', poidsKg: 3 }] }, 3, 'test-ballet')
    expect(classeArmure(bouclier).lignes.some((l) => l.libelle === 'Charisme')).toBe(false)
  })
  it('un bonus de vision dans le noir marche aussi sans vision d’espèce', () => {
    expect(visionDansLeNoir(a(MELO, 3, 'college-du-savoir'))).toBe(0)
    expect(visionDansLeNoir(a(MELO, 3, 'test-ballet'))).toBe(18)
  })
})

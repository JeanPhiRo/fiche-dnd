// Cercle de la Terre : changer de terrain au repos long, et ce qui en dépend (sorts, résistance, limite).
import { describe, expect, it } from 'vitest'
import type { Personnage } from '../src/donnees/personnage'
import { resistancesDetaillees } from '../src/regles/effets'
import { listeCapacites } from '../src/regles/liste-capacites'
import { reposCourt, reposLong } from '../src/regles/repos'
import { preparation, sortsDOrigine } from '../src/regles/sorts'
import { changerTerrain, terrains } from '../src/regles/terrain'
import { BRANN } from './persos/brann'
import { ORLA } from './persos/lanceurs'

const a = (niveau: number, plus: Personnage['niveaux'] = []): Personnage => ({ ...ORLA, niveaux: [{ ...ORLA.niveaux[0], niveau }, ...plus] })
const refs = (p: Personnage) => sortsDOrigine(p).map((s) => s.ref)
const guerrier2 = [{ classe: 'guerrier', niveau: 2, sousClasse: null, pvGagnes: [6, 6] }]

describe('Terrain du druide', () => {
  it('proposé seulement au Cercle de la Terre, dès le niveau 3', () => {
    expect(terrains(BRANN)).toBeNull()
    expect(terrains(a(2))).toBeNull()
    expect(terrains(ORLA)).toMatchObject({ actuel: 'terres-temperees' })
    expect(terrains(ORLA)!.options).toHaveLength(4)
  })
  it('changer de terrain remplace les sorts et ne laisse qu’un choix', () => {
    const q = reposLong(changerTerrain(ORLA, 'terres-arides'))
    expect(refs(q)).toEqual(expect.arrayContaining(['flou', 'mains-brulantes', 'trait-de-feu', 'boule-de-feu']))
    for (const x of ['foulee-brumeuse', 'sommeil', 'eclair', 'fletrissement']) expect(refs(q)).not.toContain(x)
    expect(q.choix.filter((c) => c.source === 'sorts-du-cercle-de-la-terre')).toEqual([{ niveau: 3, type: 'option', source: 'sorts-du-cercle-de-la-terre', ref: 'terres-arides' }])
  })
  it('garder son terrain, ou un repos sans choix, ne change rien', () => {
    expect(changerTerrain(ORLA, 'terres-temperees')).toBe(ORLA)
    expect(changerTerrain(ORLA, 'inconnu')).toBe(ORLA)
    expect(reposLong(ORLA).choix).toEqual(ORLA.choix)
    expect(reposCourt(ORLA).choix).toEqual(ORLA.choix)
  })
  it('multiclassage : les sorts suivent le niveau de druide', () => {
    expect(refs(a(3, guerrier2))).toContain('sommeil')
    expect(refs(a(3, guerrier2))).not.toContain('eclair')
    expect(refs(a(5, guerrier2))).toContain('eclair')
    expect(refs(a(5, guerrier2))).not.toContain('liberte-de-mouvement')
  })
  it.each([['terres-arides', 'feu'], ['terres-polaires', 'froid'], ['terres-temperees', 'foudre'], ['terres-tropicales', 'poison']])('niveau 10, %s : résistance %s', (t, d) => {
    const source = (p: Personnage) => resistancesDetaillees(p).filter((r) => r.sources.some((s) => s.nom === 'Protégé de dame Nature')).map((r) => r.degats)
    expect(source(changerTerrain(a(10), t))).toEqual([d])
    expect(source(changerTerrain(a(9), t))).toEqual([])
  })
  it('un sort préparé que le terrain donne aussi ne compte pas dans la limite', () => {
    const double: Personnage = { ...ORLA, sorts: [...ORLA.sorts, { ref: 'flou', prepare: true, source: 'classe', toujours: false }] }
    const n = preparation(ORLA).prepares
    expect(preparation(double).prepares).toBe(n + 1)
    expect(preparation(changerTerrain(double, 'terres-arides')).prepares).toBe(n)
  })
  it('le terrain est affiché dans Capacités', () => {
    expect(listeCapacites(ORLA).flatMap((g) => g.capacites).find((c) => c.id === 'sorts-du-cercle-de-la-terre')?.option).toBe('Terres tempérées')
  })
})

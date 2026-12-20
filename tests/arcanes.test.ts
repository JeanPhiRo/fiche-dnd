// Lot 8b : magicien (grimoire), ensorceleur (points de sorcellerie, métamagie), occultiste (pacte, manifestations).
import { describe, expect, it } from 'vitest'
import { Personnage } from '../src/donnees/personnage'
import { sort } from '../src/referentiel'
import { blocsDeChoix, brouillonVide, creerPersonnage, manque, type Brouillon } from '../src/regles/creation'
import { classeArmure, pvMax } from '../src/regles/defense'
import { resistances } from '../src/regles/effets'
import { besoinsMontee, choixVide, etapesMontee, manqueMontee, monterNiveau } from '../src/regles/montee'
import { gainsReposCourt, reposCourt, reposLong, ressources, utiliserRessource } from '../src/regles/repos'
import { budgetRestauration, convertirEmplacement, creationsPossibles, creerEmplacement, restaurationMagique } from '../src/regles/sorcellerie'
import {
  basculerPreparation, effetSort, emplacements, gratuitDisponible, incantation, incantationPour, preparation, sortsDeClasse, sortsDOrigine,
  sortsPourGrimoire, utiliserGratuit, depenserEmplacement,
} from '../src/regles/sorts'
import { KAEL, MORGANE, YSOLDE } from './persos/arcanes'

const a = (p: Personnage, n: number) => ({ ...p, niveaux: [{ ...p.niveaux[0], niveau: n, sousClasse: n >= 3 ? p.niveaux[0].sousClasse : null, pvGagnes: Array.from({ length: n }, (_, i) => p.niveaux[0].pvGagnes[i] ?? p.niveaux[0].pvGagnes[1]) }], choix: p.choix.filter((c) => c.niveau <= n) })
const res = (p: Personnage, id: string) => ressources(p).find((x) => x.id === id)
const totaux = (p: Personnage) => emplacements(p).map((e) => e.total)

describe('Les trois persos de contrôle sont valides', () => {
  it.each([['Ysolde', YSOLDE], ['Kael', KAEL], ['Morgane', MORGANE]])('%s', (_, p) => expect(Personnage.safeParse(p).success).toBe(true))
})

describe('Magicien (Ysolde, Évocatrice)', () => {
  it('niveau 5 : DD, attaque, emplacements de lanceur complet, préparés', () => {
    expect(incantation(YSOLDE)).toMatchObject({ carac: 'int', dd: 15, attaque: 7 })
    expect(totaux(YSOLDE)).toEqual([4, 3, 2])
    expect(totaux(a(YSOLDE, 20))).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1])
    expect(preparation(YSOLDE)).toMatchObject({ limite: 9, prepares: 9 })
    expect(pvMax(YSOLDE)).toBe(6 + 4 * 4 + 5 * 2)
  })
  it('RM54 : la liste de sorts est le grimoire ; on ne prépare rien hors du grimoire', () => {
    expect(sortsDeClasse(YSOLDE).map((s) => s.id).sort()).toEqual([...YSOLDE.grimoire!].sort())
    const ouvert = { ...YSOLDE, preparationOuverte: true, sorts: YSOLDE.sorts.filter((s) => s.ref !== 'contresort') }
    expect(basculerPreparation(ouvert, 'hate')).toMatchObject({ ok: false, raison: expect.stringContaining('grimoire') })
    expect(basculerPreparation(ouvert, 'eclair').ok).toBe(true)
    expect(sortsPourGrimoire(YSOLDE).map((s) => s.id)).toContain('hate')
    expect(sortsPourGrimoire(YSOLDE).map((s) => s.id)).not.toContain('boule-de-feu')
    expect(sortsPourGrimoire(YSOLDE).every((s) => s.niveau <= 3)).toBe(true)
  })
  it('Restauration magique : moitié du niveau (arrondie au supérieur), pas de 6e niveau', () => {
    expect(budgetRestauration(YSOLDE)).toBe(3)
    const fatigue = { ...YSOLDE, emplacementsDepenses: { 1: 2, 2: 1, 3: 1 } }
    expect(restaurationMagique(fatigue, { 3: 1 })!.emplacementsDepenses).toEqual({ 1: 2, 2: 1, 3: 0 })
    expect(restaurationMagique(fatigue, { 1: 1, 2: 1 })!.emplacementsDepenses).toEqual({ 1: 1, 2: 0, 3: 1 })
    expect(restaurationMagique(fatigue, { 2: 1, 3: 1 })).toBeNull() // 5 > 3
    expect(restaurationMagique(fatigue, { 2: 2 })).toBeNull() // un seul emplacement du 2e dépensé
    expect(res(YSOLDE, 'restauration-magique')).toMatchObject({ total: 1, recharge: 'repos-long' })
  })
  it('Évocation améliorée (10) : + Intelligence aux dégâts des sorts d’Évocation', () => {
    expect(effetSort(YSOLDE, sort('boule-de-feu')!).degats).toBe('8d6')
    expect(effetSort(a(YSOLDE, 10), sort('boule-de-feu')!).degats).toBe('8d6 + 4')
    expect(effetSort(a(YSOLDE, 10), sort('rayon-de-givre')!).degats).toBe('2d8 + 4')
  })
  it('montée : 2 sorts au grimoire, 4 au niveau 3 avec Évocateur érudit (dont 2 d’Évocation), préparés depuis le grimoire', () => {
    const b6 = besoinsMontee(YSOLDE)
    expect(b6.grimoire).toMatchObject({ nombre: 2, evocation: 0 })
    expect(b6.grimoire!.parmi).toContain('hate')
    expect(b6.grimoire!.parmi).not.toContain('boule-de-feu')
    expect(etapesMontee(b6)).toContain('sorts')
    const niv1 = ['armure-du-mage', 'bouclier', 'projectile-magique', 'vague-tonnante', 'sommeil']
    const deux = { ...a(YSOLDE, 2), grimoire: YSOLDE.grimoire!.slice(0, 8), sorts: YSOLDE.sorts.filter((s) => s.toujours || niv1.includes(s.ref)).map((s) => ({ ...s, prepare: true })) }
    const b3 = besoinsMontee(deux, { sousClasse: 'evocateur' })
    expect(b3.grimoire).toMatchObject({ nombre: 4, evocation: 2 })
    const ch = { ...choixVide(), pv: { mode: 'moyenne' as const, valeur: 4 }, sousClasse: 'evocateur', grimoire: ['hate', 'lenteur', 'eclair', 'invisibilite'] }
    expect(manqueMontee(deux, b3, 'sorts', ch)).toMatch(/Évocation/)
    const ch2 = { ...ch, grimoire: ['rayon-ardent', 'fracassement', 'invisibilite', 'flou'] }
    expect(manqueMontee(deux, besoinsMontee(deux, ch2), 'sorts', { ...ch2, prepares: [] })).toMatch(/préparer/)
    expect(besoinsMontee(deux, ch2).prepares!.parmi).toEqual(expect.arrayContaining(['rayon-ardent', 'invisibilite']))
    expect(besoinsMontee(deux, ch2).prepares!.parmi).not.toContain('toile-d-araignee')
    const q = monterNiveau(deux, { ...ch2, prepares: ['rayon-ardent'] })
    expect(q.grimoire).toEqual(expect.arrayContaining(['rayon-ardent', 'fracassement', 'invisibilite', 'flou']))
    expect(q.grimoire).toHaveLength(12)
  })
  it('création : 6 sorts au grimoire, puis 4 préparés parmi eux', () => {
    const b: Brouillon = { ...brouillonVide(), classe: 'magicien', historique: 'sage', espece: 'humain' }
    const blocs = blocsDeChoix(b)
    const g = blocs.find((x) => x.type === 'grimoire')!
    expect(g).toMatchObject({ nombre: 6 })
    const pr = blocs.find((x) => x.type === 'prepares')!
    expect(pr).toMatchObject({ nombre: 4, parmi: [] })
    const b2 = { ...b, grimoire: ['armure-du-mage', 'bouclier', 'sommeil', 'projectile-magique', 'feuille-morte', 'detection-de-la-magie'], prepares: ['bouclier', 'sommeil', 'projectile-magique', 'armure-du-mage'] }
    const pr2 = blocsDeChoix(b2).find((x) => x.type === 'prepares')!
    expect(manque(b2, pr2)).toBe(0)
    expect(manque(b2, blocsDeChoix(b2).find((x) => x.type === 'grimoire')!)).toBe(0)
  })
})

describe('Ensorceleur (Kael, Sorcellerie draconique)', () => {
  it('niveau 6 : DD, points de sorcellerie, CA d’écailles, résistance au feu, PV draconiques', () => {
    expect(incantation(KAEL)).toMatchObject({ carac: 'cha', dd: 15, attaque: 7 })
    expect(res(KAEL, 'reserve-arcanique')).toMatchObject({ nom: 'Points de sorcellerie', total: 6, restants: 6 })
    expect(res(a(KAEL, 1), 'reserve-arcanique')).toBeUndefined()
    expect(classeArmure(KAEL).total).toBe(10 + 2 + 4)
    expect(resistances(KAEL)).toContain('feu')
    expect(pvMax(KAEL)).toBe(6 + 5 * 4 + 6 * 1 + 6)
    expect(totaux(KAEL)).toEqual([4, 3, 3])
  })
  it('Sorcellerie innée : 2 utilisations, DD +1 pendant qu’elle est active', () => {
    expect(res(KAEL, 'sorcellerie-innee')).toMatchObject({ total: 2 })
    const u = utiliserRessource(KAEL, 'sorcellerie-innee', () => 1)!
    expect(u.perso.modes).toContain('sorcellerie-innee')
    expect(incantation(u.perso).dd).toBe(16)
    expect(incantation(reposCourt(u.perso)).dd).toBe(15)
  })
  it('points ↔ emplacements : créer (coût et niveau minimum), convertir (sans dépasser le maximum)', () => {
    expect(creationsPossibles(KAEL).map((c) => c.niveau)).toEqual([1, 2, 3])
    const q = creerEmplacement(KAEL, 3)!
    expect(res(q, 'reserve-arcanique')!.restants).toBe(1)
    expect(totaux(q)).toEqual([4, 3, 4])
    expect(creerEmplacement(q, 1)).toBeNull()
    expect(totaux(reposLong(q))).toEqual([4, 3, 3])
    expect(convertirEmplacement(KAEL, 1)).toBeNull() // déjà au maximum
    const r = convertirEmplacement(q, 2)!
    expect(res(r, 'reserve-arcanique')!.restants).toBe(3)
    expect(emplacements(r)[1].restants).toBe(2)
  })
  it('Restauration ensorcelée (5) : la moitié du niveau en points', () => {
    const vide = { ...KAEL, ressources: { 'reserve-arcanique': 6 } }
    const u = utiliserRessource(vide, 'restauration-ensorcelee', () => 1)!
    expect(res(u.perso, 'reserve-arcanique')!.restants).toBe(3)
  })
  it('Métamagie : 2 au niveau 2, 4 au niveau 10, une peut être remplacée', () => {
    expect(besoinsMontee(KAEL).multiples).toEqual([])
    const neuf = a(KAEL, 9)
    const b = besoinsMontee(neuf)
    expect(b.multiples).toHaveLength(1)
    expect(b.multiples[0]).toMatchObject({ id: 'metamagie', nombre: 4, actuels: ['sort-accelere', 'sort-jumeau'] })
    expect(b.multiples[0].erreur(['sort-accelere', 'sort-jumeau', 'sort-subtil'])).toMatch(/encore 1/)
    expect(b.multiples[0].erreur(['sort-accelere', 'sort-subtil', 'sort-ample', 'sort-etendu'])).toBeNull()
    expect(b.multiples[0].erreur(['sort-subtil', 'sort-ample', 'sort-etendu', 'sort-chercheur'])).toMatch(/qu’une/)
    const q = monterNiveau(neuf, { ...choixVide(), pv: { mode: 'moyenne', valeur: 4 }, multiples: { metamagie: ['sort-accelere', 'sort-subtil', 'sort-ample', 'sort-etendu'] } })
    expect(q.choix.filter((c) => c.source === 'metamagie').map((c) => c.ref).sort()).toEqual(['sort-accelere', 'sort-ample', 'sort-etendu', 'sort-subtil'])
  })
})

describe('Occultiste (Morgane, Fiélon)', () => {
  it('RM55 : emplacements de pacte, tous du même niveau, rendus au repos court', () => {
    expect(incantation(MORGANE)).toMatchObject({ carac: 'cha', dd: 17, attaque: 9 })
    const e = emplacements(MORGANE)
    expect(e).toHaveLength(5)
    expect(e[4]).toMatchObject({ niveau: 5, total: 3, restants: 3, pacte: true })
    expect(e.slice(0, 4).every((x) => x.total === 0)).toBe(true)
    expect(emplacements(a(MORGANE, 1)).map((x) => [x.niveau, x.total])).toEqual([[1, 1]])
    const q = { ...MORGANE, emplacementsDepenses: depenserEmplacement(MORGANE, 5)! }
    expect(q.emplacementsDepenses).toEqual({ pacte: 1 })
    expect(gainsReposCourt(q)).toEqual(expect.arrayContaining([{ nom: 'Emplacements de pacte', avant: 2, apres: 3 }]))
    expect(emplacements(reposCourt(q))[4].restants).toBe(3)
    expect(sortsDeClasse(MORGANE).every((s) => s.niveau <= 5)).toBe(true)
    expect(sortsDeClasse(a(MORGANE, 4)).every((s) => s.niveau <= 2)).toBe(true)
  })
  it('Rouerie magique : la moitié des emplacements (arrondie au supérieur)', () => {
    const vide = { ...MORGANE, emplacementsDepenses: { pacte: 3 } }
    expect(emplacements(utiliserRessource(vide, 'rouerie-magique', () => 1)!.perso)[4].restants).toBe(2)
  })
  it('Décharge occulte : 3 rayons au niveau 11, + Charisme avec Décharge déchirante', () => {
    expect(effetSort(MORGANE, sort('decharge-occulte')!)).toMatchObject({ degats: '1d10 + 5', rayons: 3, typeDegats: 'force' })
    const sans = { ...MORGANE, choix: MORGANE.choix.filter((c) => c.ref !== 'decharge-dechirante') }
    expect(effetSort(sans, sort('decharge-occulte')!).degats).toBe('1d10')
  })
  it('manifestations : sorts à volonté, Arcanum mystique gratuit 1 fois par repos long', () => {
    const o = sortsDOrigine(MORGANE)
    expect(o.find((x) => x.ref === 'armure-du-mage')).toMatchObject({ aVolonte: true, cle: 'manifestations-occultes' })
    expect(o.find((x) => x.ref === 'deguisement')).toMatchObject({ aVolonte: true })
    expect(gratuitDisponible(MORGANE, 'armure-du-mage')).toBe(true)
    expect(gratuitDisponible(utiliserGratuit(MORGANE, 'armure-du-mage'), 'armure-du-mage')).toBe(true)
    expect(o.find((x) => x.ref === 'cercle-de-mort')).toMatchObject({ gratuit: true, nomSource: 'Arcanum mystique' })
    expect(gratuitDisponible(utiliserGratuit(MORGANE, 'cercle-de-mort'), 'cercle-de-mort')).toBe(false)
    expect(incantationPour(MORGANE, 'cercle-de-mort')).toMatchObject({ carac: 'cha', dd: 17 })
    expect(o.find((x) => x.ref === 'contact-avec-les-plans')).toMatchObject({ gratuit: true })
  })
  it('montée : une manifestation de plus au niveau 12 (prérequis), arcanum du 7e au niveau 13', () => {
    const b12 = besoinsMontee(MORGANE)
    expect(b12.multiples[0]).toMatchObject({ id: 'manifestations-occultes', nombre: 8 })
    const opts = Object.fromEntries(b12.multiples[0].options.map((x) => [x.id, x.grise ?? null]))
    expect(opts['lame-devorante']).toBeNull()
    expect(opts['vision-sorciere']).toBe('Niveau 15')
    expect(opts['present-des-sauveurs']).toMatch(/Pacte du grimoire/)
    expect(b12.arcanum).toBeNull()
    const avec = [...b12.multiples[0].actuels, 'lame-devorante']
    expect(b12.multiples[0].erreur(avec)).toBeNull()
    expect(b12.multiples[0].erreur([...b12.multiples[0].actuels.filter((x) => x !== 'lame-assoiffee'), 'lame-devorante', 'esprit-occulte'])).toMatch(/Lame assoiffée/)
    const douze = monterNiveau(MORGANE, { ...choixVide(), pv: { mode: 'moyenne', valeur: 5 }, multiples: { 'manifestations-occultes': avec }, prepares: [] })
    const b13 = besoinsMontee(douze)
    expect(b13.arcanum).toMatchObject({ niveau: 7 })
    expect(b13.arcanum!.parmi).toContain('doigt-de-mort')
    expect(manqueMontee(douze, b13, 'sorts', { ...choixVide(), prepares: ['changement-de-plan'] })).toMatch(/arcanum/)
  })
  it('création : une manifestation au niveau 1, celles à prérequis grisées', () => {
    const b: Brouillon = { ...brouillonVide(), classe: 'occultiste', historique: 'acolyte', espece: 'humain' }
    const bloc = blocsDeChoix(b).find((x) => x.type === 'multiples')!
    expect(bloc).toMatchObject({ id: 'manifestations-occultes', nombre: 1 })
    if (bloc.type !== 'multiples') throw new Error()
    expect(bloc.options.find((o) => o.id === 'pacte-de-la-lame')!.grise).toBeUndefined()
    expect(bloc.options.find((o) => o.id === 'mille-visages')!.grise).toBe('Niveau 2')
    expect(blocsDeChoix(b).some((x) => x.type === 'option' && x.id === 'manifestations-occultes')).toBe(false)
    const b2 = { ...b, multiples: { 'manifestations-occultes': ['pacte-de-la-chaine'] } }
    expect(manque(b2, blocsDeChoix(b2).find((x) => x.type === 'multiples')!)).toBe(0)
    const p = creerPersonnage({ ...b2, nom: 'Test', base: { for: 8, dex: 14, con: 13, int: 12, sag: 10, cha: 15 }, bonus: { cha: 2, sag: 1 } }, [], 'p_t', '2026-12-20T00:00:00.000Z')
    expect(p.choix).toEqual(expect.arrayContaining([{ niveau: 1, type: 'option', source: 'manifestations-occultes', ref: 'pacte-de-la-chaine' }]))
    expect(sortsDOrigine(p).find((x) => x.ref === 'appel-de-familier')).toMatchObject({ aVolonte: true })
  })
})

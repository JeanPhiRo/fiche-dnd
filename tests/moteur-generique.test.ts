// Lot 2 : le moteur générique. Demir du niveau 1 au niveau 20 (valeurs des tables du livre),
// Brann le guerrier nain Champion, et un test par règle (RM) pour ce que le lot 2 ajoute.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { Personnage } from '../src/donnees/personnage'
import { classes, dons, especes, sort, sousClasses } from '../src/referentiel'
import type { Effet } from '../src/referentiel/schemas'
import { augmentations, caracteristiquesPrincipales, competencesCalculees, maitrisesOutils, peutExpertise, perceptionPassive, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { attaques, bottesMax, critiqueSur, ligneArme, ligneSort, nombreAttaques } from '../src/regles/combat'
import { CODES } from '../src/regles/codes'
import { classeArmure, formationArmures, initiative, pvMax } from '../src/regles/defense'
import { ajuste, codeActif, effetsActifs, resistances } from '../src/regles/effets'
import { appliquerEtat, effetsEtats, ETATS_CALCULES } from '../src/regles/etats'
import { resume } from '../src/regles/identite'
import { convertir, enCuivre, vitesse, toutRegrouper } from '../src/regles/inventaire'
import { changementsReposLong, conduitDivin, desDeVie, gainsReposCourt, optionsConduit, reposCourt, reposLong, ressources, secondSouffle, utiliserRessource } from '../src/regles/repos'
import { effetSort, emplacements, estLanceur, incantation, preparation, sortsAccordes, sortsDeClasse, sortsMineursMax } from '../src/regles/sorts'
import { arme } from '../src/referentiel'
import { BRANN } from './persos/brann'

// Demir à un niveau donné : PV moyens (5) à chaque niveau après le premier, rien de dépensé.
const demir = (niveau: number): Personnage => ({
  ...DEMIR,
  niveaux: [{ classe: 'clerc', niveau, sousClasse: niveau >= 3 ? 'domaine-de-la-vie' : null, pvGagnes: [8, ...Array(niveau - 1).fill(5)] }],
  emplacementsDepenses: {},
  ressources: {},
})
const NIVEAUX = Array.from({ length: 20 }, (_, i) => i + 1)

// Table du Clerc (SRD 5.2.1) : maîtrise, sorts mineurs, sorts préparés, Conduit divin, emplacements.
const TABLE_CLERC: Record<number, [number, number, number, number, number[]]> = {
  1: [2, 3, 4, 0, [2]], 2: [2, 3, 5, 2, [3]], 3: [2, 3, 6, 2, [4, 2]], 4: [2, 4, 7, 2, [4, 3]],
  5: [3, 4, 9, 2, [4, 3, 2]], 6: [3, 4, 10, 3, [4, 3, 3]], 7: [3, 4, 11, 3, [4, 3, 3, 1]], 8: [3, 4, 12, 3, [4, 3, 3, 2]],
  9: [4, 4, 14, 3, [4, 3, 3, 3, 1]], 10: [4, 5, 15, 3, [4, 3, 3, 3, 2]], 11: [4, 5, 16, 3, [4, 3, 3, 3, 2, 1]],
  12: [4, 5, 16, 3, [4, 3, 3, 3, 2, 1]], 13: [5, 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]], 14: [5, 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]],
  15: [5, 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]], 16: [5, 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]],
  17: [6, 5, 19, 3, [4, 3, 3, 3, 2, 1, 1, 1, 1]], 18: [6, 5, 20, 4, [4, 3, 3, 3, 3, 1, 1, 1, 1]],
  19: [6, 5, 21, 4, [4, 3, 3, 3, 3, 2, 1, 1, 1]], 20: [6, 5, 22, 4, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
}

describe('Demir du niveau 1 au niveau 20', () => {
  it.each(NIVEAUX)('niveau %i : PV max = 8 + 5 par niveau après le 1er + CON 2 par niveau', (n) =>
    expect(pvMax(demir(n))).toBe(8 + 5 * (n - 1) + 2 * n))
  it.each(NIVEAUX)('niveau %i : DD et attaque de sort = 8 + SAG 3 + maîtrise', (n) => {
    const pb = TABLE_CLERC[n][0]
    expect(incantation(demir(n))).toMatchObject({ lanceur: true, dd: 11 + pb, attaque: 3 + pb })
  })
  it.each(NIVEAUX)('niveau %i : emplacements de la table', (n) =>
    expect(emplacements(demir(n)).map((e) => e.total)).toEqual(TABLE_CLERC[n][4]))
  it.each(NIVEAUX)('niveau %i : sorts préparés et sorts mineurs (Protecteur : pas de mineur en plus)', (n) => {
    expect(preparation(demir(n)).limite).toBe(TABLE_CLERC[n][2])
    expect(sortsMineursMax(demir(n))).toBe(TABLE_CLERC[n][1])
  })
  it.each(NIVEAUX)('niveau %i : Conduit divin', (n) => expect(conduitDivin(demir(n)).total).toBe(TABLE_CLERC[n][3]))
  it.each(NIVEAUX)('niveau %i : sorts du Domaine de la Vie toujours préparés', (n) => {
    const attendu = n < 3 ? 0 : n < 5 ? 4 : n < 7 ? 6 : n < 9 ? 8 : 10
    expect(sortsAccordes(demir(n)).filter((s) => s.source === 'domaine-de-la-vie').length).toBe(attendu)
  })
  it.each(NIVEAUX)('niveau %i : Flamme sacrée gagne un dé aux niveaux 5, 11 et 17', (n) => {
    const des = 1 + [5, 11, 17].filter((x) => n >= x).length
    expect(effetSort(demir(n), sort('flamme-sacree')!).degats).toBe(`${des}d8`)
  })
  it.each(NIVEAUX)('niveau %i : Étincelle divine 1d8, puis 2d8 (7), 3d8 (13), 4d8 (18)', (n) => {
    const o = optionsConduit(demir(n), 13, 3)
    const des = 1 + [7, 13, 18].filter((x) => n >= x).length
    expect(o[0].des).toBe(`${des}d8 + 3`)
    expect(o.some((x) => x.id === 'survivance')).toBe(n >= 3)
  })
  it.each(NIVEAUX)('niveau %i : Disciple de la Vie à partir du niveau 3 seulement', (n) =>
    expect(effetSort(demir(n), sort('soins')!).soins).toBe(n >= 3 ? '2d8 + 6' : '2d8 + 3'))
  it.each(NIVEAUX)('niveau %i : sorts de clerc accessibles jusqu’au plus haut emplacement', (n) => {
    const max = TABLE_CLERC[n][4].length
    expect(Math.max(...sortsDeClasse(demir(n)).map((s) => s.niveau))).toBe(max)
  })
  it.each(NIVEAUX)('niveau %i : initiative et Perception passive suivent la maîtrise', (n) => {
    const pb = TABLE_CLERC[n][0]
    expect(initiative(demir(n)).total).toBe(pb) // DEX +0, Vigilant
    expect(perceptionPassive(demir(n))).toBe(10 + 3 + pb)
  })
  it.each(NIVEAUX)('niveau %i : dés de vie', (n) => expect(desDeVie(demir(n))).toMatchObject({ faces: 8, total: n }))
})

describe('Brann, guerrier nain Champion niveau 5', () => {
  const b = BRANN
  it('respecte le schéma du personnage', () => expect(Personnage.safeParse(b).success).toBe(true))
  it('résumé tiré du référentiel', () => expect(resume(b)).toBe('Guerrier 5 · Nain · Champion'))
  it('RM2 caractéristiques : Soldat +2 FOR +1 CON, niveau 4 +1 CON +1 DEX', () =>
    expect(valeurs(b)).toEqual({ for: 17, dex: 14, con: 16, int: 8, sag: 12, cha: 10 }))
  it('d’où viennent les augmentations (feuille de la caractéristique)', () => {
    expect(augmentations(b, 'con')).toEqual([{ libelle: 'Amélioration de caractéristique (niv. 4)', valeur: 1 }])
    expect(augmentations(b, 'for')).toEqual([])
  })
  it('RM4-RM5 PV max 54 = 10 + 4 × 6 + CON 3 × 5 + Ténacité naine 5', () => expect(pvMax(b)).toBe(54))
  it('RM6 CA 19 = cotte de mailles 16 + bouclier 2 + style Défense 1', () => {
    const ca = classeArmure(b)
    expect(ca.total).toBe(19)
    expect(ca.lignes.map((l) => l.libelle)).toContain('Style de combat : Défense')
    expect(ca.armureNonMaitrisee).toBeNull()
  })
  it('jets de sauvegarde FOR +6 et CON +6', () => {
    const s = sauvegardes(b)
    expect([s.for.bonus, s.con.bonus, s.dex.bonus, s.sag.bonus]).toEqual([6, 6, 2, 1])
  })
  it('compétences : Athlétisme et Intimidation (Soldat), Perception et Survie (classe)', () => {
    const m = competencesCalculees(b).filter((c) => c.maitrise).map((c) => c.id).sort()
    expect(m).toEqual(['athletisme', 'intimidation', 'perception', 'survie'])
    expect(competencesCalculees(b).find((c) => c.id === 'athletisme')!.bonus).toBe(6)
  })
  it('outils : boîte de jeux choisie (Soldat)', () => expect(maitrisesOutils(b)).toEqual(['boite-de-jeux']))
  it('caractéristique principale : la Force (Force ou Dextérité, la plus haute)', () => {
    expect(caracteristiquesPrincipales(b)).toEqual([{ carac: 'for', classe: 'Guerrier', auChoix: ['for', 'dex'] }])
    const archer: Personnage = { ...b, caracteristiques: { ...b.caracteristiques, for: 10, dex: 15 } }
    expect(caracteristiquesPrincipales(archer)[0].carac).toBe('dex')
    expect(caracteristiquesPrincipales(DEMIR)).toEqual([{ carac: 'sag', classe: 'Clerc' }])
  })
  it('initiative +2 (pas de Vigilant)', () => expect(initiative(b)).toEqual({ total: 2, vigilant: false }))
  it('vitesse du nain 9 m, résistance au poison', () => {
    expect(vitesse(b).metres).toBe(9)
    expect(resistances(b)).toEqual(['poison'])
  })
  it('ne lance pas de sorts', () => {
    expect(estLanceur(b)).toBe(false)
    expect(emplacements(b)).toEqual([])
    expect(sortsDeClasse(b)).toEqual([])
    expect(preparation(b).limite).toBe(0)
  })
  it('épée longue : +6, 1d8 + 3, 2 attaques, critique sur 19, botte Sape DD 14', () => {
    const l = ligneArme(b, 'o3', arme('epee-longue')!)
    expect(l).toMatchObject({ annonce: '+6', degats: '1d8 + 3', attaques: 2, critique: 19, botte: { nom: 'Sape', dd: 14 } })
    expect(l.sous).toContain('2 attaques')
  })
  it('javeline : lancer avec la Force, botte Ralentissement', () =>
    expect(ligneArme(b, 'o4', arme('javeline')!)).toMatchObject({ annonce: '+6', degats: '1d6 + 3', botte: { nom: 'Ralentissement', dd: 14 } }))
  it('RM24 carte Attaques : ses deux armes épinglées', () => expect(attaques(b).favoris.map((l) => l.nom)).toEqual(['Épée longue', 'Javeline']))
  it('RM18 4 bottes d’arme au niveau 5', () => expect(bottesMax(b)).toBe(4))
  it('ressources : Second souffle 3, Fougue 1, Connaissance de la pierre 3', () =>
    expect(ressources(b).map((r) => [r.id, r.total, r.recharge])).toEqual([
      ['second-souffle', 3, 'repos-long'], ['fougue', 1, 'repos-court'], ['connaissance-de-la-pierre', 3, 'repos-long'],
    ]))
  it('Second souffle : 1d10 + 5', () => expect(secondSouffle(b)).toBe('1d10 + 5'))
  it('Utiliser Second souffle : une utilisation en moins, 1d10 + 5 PV rendus sans dépasser le max', () => {
    const blesse = { ...b, pv: { ...b.pv, actuels: 30 } }
    const u = utiliserRessource(blesse, 'second-souffle', () => 7)!
    expect(u.soins).toEqual({ des: [7], fixe: 5, total: 12, avant: 30, apres: 42 })
    expect(u.perso.pv.actuels).toBe(42)
    expect(ressources(u.perso).find((r) => r.id === 'second-souffle')!.restants).toBe(2)
    expect(utiliserRessource({ ...b, pv: { ...b.pv, actuels: 50 } }, 'second-souffle', () => 10)!.perso.pv.actuels).toBe(54)
  })
  it('Utiliser Fougue : rien d’autre qu’une utilisation ; impossible quand il n’en reste plus', () => {
    const u = utiliserRessource(b, 'fougue', () => 1)!
    expect(u.soins).toBeUndefined()
    expect(u.perso.pv).toEqual(b.pv)
    expect(utiliserRessource(u.perso, 'fougue', () => 1)).toBeNull()
    expect(utiliserRessource(b, 'inconnue', () => 1)).toBeNull()
  })
  it('RM9 repos court : Fougue revient, Second souffle +1', () => {
    const q = { ...b, ressources: { 'second-souffle': 2, fougue: 1, 'connaissance-de-la-pierre': 1 } }
    expect(gainsReposCourt(q)).toEqual([{ nom: 'Second souffle', avant: 1, apres: 2 }, { nom: 'Fougue', avant: 0, apres: 1 }])
    expect(reposCourt(q).ressources).toEqual({ 'second-souffle': 1, 'connaissance-de-la-pierre': 1 })
  })
  it('RM10 repos long : tout revient, rien n’est écrit sur le Conduit divin', () => {
    const q = { ...b, ressources: { 'second-souffle': 3 } }
    expect(reposLong(q).ressources).toEqual({})
    expect(changementsReposLong(q).map((c) => c.libelle)).toEqual(['Second souffle'])
  })
})

describe('Brann aux niveaux 1, 3, 11 et 20', () => {
  const brann = (niveau: number): Personnage => ({
    ...BRANN,
    niveaux: [{ classe: 'guerrier', niveau, sousClasse: niveau >= 3 ? 'champion' : null, pvGagnes: [10, ...Array(niveau - 1).fill(6)] }],
    choix: BRANN.choix.filter((c) => c.niveau <= niveau),
  })
  it.each([
    // niveau, PV, maîtrise, attaques, critique, second souffle, fougue, bottes
    [1, 10 + 2 + 1, 2, 1, 20, 2, 0, 3],
    [3, 10 + 12 + 6 + 3, 2, 1, 19, 2, 1, 3],
    [11, 10 + 60 + 33 + 11, 4, 3, 19, 4, 1, 5],
    [20, 10 + 114 + 60 + 20, 6, 4, 18, 4, 2, 6],
  ])('niveau %i : PV %i, maîtrise +%i, %i attaque(s), critique %i, Second souffle %i, Fougue %i, %i bottes', (n, pv, pb, nb, crit, ss, fougue, bottes) => {
    const q = brann(n)
    expect(pvMax(q)).toBe(pv)
    expect(sauvegardes(q).for.bonus).toBe(3 + pb)
    expect(nombreAttaques(q)).toBe(nb)
    expect(critiqueSur(q)).toBe(crit)
    expect(ressources(q).find((r) => r.id === 'second-souffle')?.total).toBe(ss)
    expect(ressources(q).find((r) => r.id === 'fougue')?.total ?? 0).toBe(fougue)
    expect(bottesMax(q)).toBe(bottes)
  })
})

describe('Règles ajoutées ou reprises par le lot 2', () => {
  it('RM2 augmentation de caractéristique plafonnée à 20', () => {
    const q: Personnage = { ...DEMIR, choix: [...DEMIR.choix, { niveau: 4, type: 'caracteristique', source: 'asi', refs: ['sag', 'sag', 'sag', 'sag'] }] }
    expect(valeurs(q).sag).toBe(20)
  })
  it('RM3 une faveur épique dépasse 20, jusqu’à 30', () => {
    const q: Personnage = { ...DEMIR, caracteristiques: { ...DEMIR.caracteristiques, sag: 18 }, choix: [...DEMIR.choix, { niveau: 19, type: 'caracteristique', source: 'faveur', ref: 'faveur-du-destin', refs: ['sag'] }] }
    expect(valeurs(q).sag).toBe(21)
  })
  it('RM6-RM7 Protecteur donne armures lourdes et armes de guerre, par l’option choisie', () => {
    expect(formationArmures(DEMIR)).toContain('lourde')
    const sans = { ...DEMIR, choix: DEMIR.choix.filter((c) => c.ref !== 'protecteur') }
    expect(formationArmures(sans)).not.toContain('lourde')
    expect(classeArmure(sans).armureNonMaitrisee).toBe('Cotte de mailles')
  })
  it('Thaumaturge : un sort mineur en plus et + SAG à Arcanes et Religion', () => {
    const t: Personnage = { ...DEMIR, choix: DEMIR.choix.map((c) => (c.ref === 'protecteur' ? { ...c, ref: 'thaumaturge' } : c)) }
    expect(sortsMineursMax(t)).toBe(4)
    const comp = (q: Personnage, id: string) => competencesCalculees(q).find((c) => c.id === id)!.bonus
    expect(comp(t, 'religion') - comp(DEMIR, 'religion')).toBe(3)
    expect(comp(t, 'arcanes') - comp(DEMIR, 'arcanes')).toBe(3)
  })
  it('RM11 épuisement : −2 par niveau aux jets de d20, −1,5 m de vitesse, pas sur la Perception passive', () => {
    const q = { ...DEMIR, epuisement: 2 }
    expect(initiative(q).total).toBe(initiative(DEMIR).total - 4)
    expect(sauvegardes(q).sag.bonus).toBe(sauvegardes(DEMIR).sag.bonus - 4)
    expect(competencesCalculees(q)[0].bonus).toBe(competencesCalculees(DEMIR)[0].bonus - 4)
    expect(vitesse(q).metres).toBe(6)
    expect(perceptionPassive(q)).toBe(perceptionPassive(DEMIR))
    expect(ligneSort(q, 'arme-spirituelle')!.bonus).toBe(1)
  })
  it('RM28 états : entravé → vitesse 0 et désavantage aux attaques', () => {
    const q = appliquerEtat(DEMIR, 'entrave')
    expect(vitesse(q).metres).toBe(0)
    expect(effetsEtats(q).desavantageAttaques).toEqual(['entrave'])
  })
  it('RM12 un état qui neutralise brise la concentration', () => {
    const q = appliquerEtat({ ...DEMIR, concentration: 'benediction' }, 'paralyse')
    expect(q.concentration).toBeNull()
    expect(effetsEtats(q).echecJsForDex).toEqual(['paralyse'])
    expect(appliquerEtat({ ...DEMIR, concentration: 'benediction' }, 'empoisonne').concentration).toBe('benediction')
  })
  it('RM28 chaque état calculé existe dans le référentiel', async () => {
    const etats = await (await import('../src/referentiel')).chargerEtats()
    for (const e of ETATS_CALCULES) expect(etats.some((x) => x.id === e), e).toBe(true)
  })
  it('RM21 conversion de monnaie, sans perte', () => {
    const b = { pp: 0, po: 5, pe: 0, pa: 0, pc: 150 }
    expect(convertir(b, 'pc', 'po', 150)).toEqual({ pp: 0, po: 6, pe: 0, pa: 0, pc: 50 })
    expect(convertir(b, 'po', 'pa', 2)).toEqual({ pp: 0, po: 3, pe: 0, pa: 20, pc: 150 })
    expect(convertir(b, 'pc', 'po', 50)).toBeNull()
    expect(convertir(b, 'po', 'pa', 9)).toBeNull()
  })
  it('RM21 « Tout regrouper » garde la valeur totale', () => {
    const b = { pp: 0, po: 42, pe: 3, pa: 26, pc: 135 }
    const r = toutRegrouper(b)
    expect(enCuivre(r)).toBe(enCuivre(b))
    expect(r).toEqual({ pp: 0, po: 47, pe: 0, pa: 4, pc: 5 })
  })
  it('RM21 « Tout regrouper » s’arrête à l’or et garde le platine', () => {
    const b = { pp: 2, po: 42, pe: 0, pa: 6, pc: 0 }
    expect(toutRegrouper(b)).toEqual(b)
    expect(toutRegrouper({ pp: 1, po: 0, pe: 0, pa: 0, pc: 250 })).toEqual({ pp: 1, po: 2, pe: 0, pa: 5, pc: 0 })
  })
  it('RM31 expertise seulement sur une compétence maîtrisée, une fois', () => {
    expect(peutExpertise(DEMIR, 'religion')).toBe(true)
    expect(peutExpertise(DEMIR, 'arcanes')).toBe(false)
    expect(peutExpertise({ ...DEMIR, expertises: ['religion'] }, 'religion')).toBe(false)
  })
  it('RM32 objet magique équipé : attaque, dégâts, CA, sauvegardes, dégâts en plus, résistance', () => {
    const q: Personnage = {
      ...BRANN,
      objets: BRANN.objets.map((o) =>
        o.id === 'o3' ? { ...o, magie: { attaque: 1, degats: 1, degatsEnPlus: [{ de: '1d6', type: 'feu' }] } }
        : o.id === 'o2' ? { ...o, magie: { ca: 1, sauvegardes: { dex: 1 }, resistances: ['feu'] } } : o),
    }
    expect(ligneArme(q, 'o3', arme('epee-longue')!)).toMatchObject({ annonce: '+7', degats: '1d8 + 4 + 1d6 feu' })
    expect(classeArmure(q).total).toBe(20)
    expect(sauvegardes(q).dex.bonus).toBe(3)
    expect(resistances(q).sort()).toEqual(['feu', 'poison'])
  })
  it('RM32 un objet magique rangé dans le sac ne compte pas', () => {
    const q: Personnage = { ...BRANN, objets: BRANN.objets.map((o) => (o.id === 'o2' ? { ...o, place: 'sac' as const, magie: { ca: 1 } } : o)) }
    expect(classeArmure(q).total).toBe(17)
  })
  it('RM33 ajuster suit le calcul, remplacer le fige', () => {
    const q: Personnage = { ...DEMIR, ajustements: { ca: { mode: 'ajuster', valeur: 1, raison: 'Anneau' }, initiative: { mode: 'remplacer', valeur: 5 } } }
    expect(classeArmure(q).total).toBe(19)
    expect(classeArmure(q).lignes.at(-1)).toEqual({ libelle: 'Ajustement manuel', valeur: 1 })
    expect(initiative(q).total).toBe(5)
    expect(initiative({ ...q, epuisement: 3 }).total).toBe(5)
    expect(ajuste(q, 'ca', 18)).toEqual({ valeur: 19, calcule: 18, ajustement: { mode: 'ajuster', valeur: 1, raison: 'Anneau' } })
  })
  it('RM33 valeurs modifiées sur une caractéristique, une compétence, le DD', () => {
    const q: Personnage = { ...DEMIR, ajustements: { 'carac:for': { mode: 'remplacer', valeur: 19 }, 'competence:histoire': { mode: 'ajuster', valeur: 2 }, 'dd-sorts': { mode: 'ajuster', valeur: 1 } } }
    expect(valeurs(q).for).toBe(19)
    expect(competencesCalculees(q).find((c) => c.id === 'histoire')!.bonus).toBe(competencesCalculees(DEMIR).find((c) => c.id === 'histoire')!.bonus + 2)
    expect(incantation(q).dd).toBe(14)
  })
  it('un export d’avant le lot 2 (sans les nouveaux champs) reste valide', () => {
    const { ajustements: _a, ...ancien } = { ...DEMIR, ajustements: undefined }
    expect(Personnage.safeParse(ancien).success).toBe(true)
  })
})

describe('Liste d’effets et calculs dédiés', () => {
  it('Demir : effets de sa classe, de son domaine, de son espèce et de ses dons, avec leur source', () => {
    const sources = new Set(effetsActifs(DEMIR).map((x) => `${x.source.type}:${x.source.id}`))
    for (const s of ['classe:ordre-divin', 'classe:conduit-divin', 'sous-classe:disciple-de-la-vie', 'espece:ingenieux', 'don:vigilant']) expect(sources.has(s), s).toBe(true)
  })
  it('un effet de niveau trop élevé n’est pas actif', () => {
    expect(codeActif(demir(2), 'disciple-de-la-vie')).toBe(false)
    expect(codeActif(demir(3), 'disciple-de-la-vie')).toBe(true)
  })
  it('chaque code du référentiel a son traitement (aucun oubli silencieux)', () => {
    const tous: Effet[] = [
      ...Object.values(classes).flatMap((c) => c.aptitudes.flatMap((a) => [...(a.effets ?? []), ...(a.options ?? []).flatMap((o) => o.effets ?? [])])),
      ...Object.values(sousClasses).flatMap((s) => s.aptitudes.flatMap((a) => a.effets ?? [])),
      ...Object.values(especes).flatMap((e) => e.traits.flatMap((t) => [...(t.effets ?? []), ...(t.options ?? []).flatMap((o) => o.effets ?? [])])),
      ...Object.values(dons).flatMap((d) => d.effets),
    ]
    const codes = [...new Set(tous.flatMap((e) => (e.type === 'special' ? [e.code] : [])))]
    for (const c of codes) expect(CODES[c], c).toBeDefined()
    // Lot 8c : codes employés seulement par le pack privé (testés avec des sous-classes inventées dans lot8c.test.ts).
    const packSeul = ['erudit-abjuration', 'erudit-divination', 'erudit-illusion', 'defense-sans-armure-cha-sans-bouclier', 'relance-1-soins']
    expect(Object.keys(CODES).filter((c) => !packSeul.includes(c)).sort()).toEqual(codes.sort())
  })
})

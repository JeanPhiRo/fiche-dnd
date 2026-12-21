// Lot 3 : création d'un personnage de niveau 1 (RM1 à RM4, RM18, RM22, RM24).
import { describe, expect, it } from 'vitest'
import { Personnage } from '../src/donnees/personnage'
import equipementJson from '../referentiel/equipement.json'
import type { Objet } from '../src/referentiel/schemas'
import { competencesCalculees, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { attaques, epinglesParDefaut, ligneArme } from '../src/regles/combat'
import { classeArmure, initiative, pvMax } from '../src/regles/defense'
import { resistances } from '../src/regles/effets'
import { vitesse } from '../src/regles/inventaire'
import { incantation, preparation, sortsAccordes } from '../src/regles/sorts'
import {
  baseValide, blocsDeChoix, LISTES_INITIE, sortsDeListe, bloquant, bonusValide, brouillonVide, competencesAcquises, creerPersonnage, equiper, lancer4d6, manque,
  pointsDepenses, type Brouillon,
} from '../src/regles/creation'
import { arme } from '../src/referentiel'

const CATALOGUE = equipementJson as Objet[]
const creer = (b: Brouillon) => creerPersonnage(b, CATALOGUE, 'p_test', '2026-12-15T00:00:00.000Z')

// Demir refait au niveau 1 avec l'assistant.
const DEMIR_1: Brouillon = {
  ...brouillonVide(), etape: 5, classe: 'clerc', historique: 'acolyte', espece: 'humain', taille: 'M',
  bonus: { sag: 2, cha: 1 }, methode: 'standard', base: { for: 13, dex: 10, con: 14, int: 8, sag: 15, cha: 12 },
  options: { 'ordre-divin': 'protecteur' }, competences: { clerc: ['medecine', 'persuasion'], competent: ['perception'] },
  donEspece: 'vigilant', mineurs: ['assistance', 'flamme-sacree', 'thaumaturgie'],
  prepares: ['benediction', 'injonction', 'soins', 'bouclier-de-la-foi'],
  initie: { acolyte: { liste: 'clerc', mineurs: ['lumiere', 'stabilisation'], sort: 'sanctuaire' } },
  langues: ['elfique', 'nain'], equipementClasse: 'A', equipementHistorique: 'A', nom: 'Demir', alignement: 'Neutre bon',
}

// Un guerrier archer : elfe sylvestre, soldat, style Archerie, équipement B (arc long).
const ARCHER: Brouillon = {
  ...brouillonVide(), classe: 'guerrier', historique: 'soldat', espece: 'elfe', bonus: { dex: 2, con: 1 }, methode: 'points',
  base: { for: 10, dex: 15, con: 14, int: 10, sag: 13, cha: 8 }, options: { 'lignage-elfique': 'elfe-sylvestre' },
  competences: { guerrier: ['acrobaties', 'perception'], 'sens-aiguises': ['survie'] }, outils: { soldat: ['boite-de-jeux'] },
  donStyle: 'archerie', bottes: ['arc-long', 'cimeterre', 'epee-courte'], langues: ['elfique', 'gobelin'],
  equipementClasse: 'B', equipementHistorique: 'B', nom: 'Lyra',
}

describe('RM1 valeurs de départ', () => {
  it('tableau standard : chaque valeur une seule fois', () => {
    expect(baseValide(DEMIR_1)).toBe(true)
    expect(baseValide({ ...DEMIR_1, base: { ...DEMIR_1.base, dex: 15 } })).toBe(false)
  })
  it('achat de points : 27 points, valeurs de 8 à 15 (coûts SRD)', () => {
    expect(pointsDepenses({ for: 15, dex: 15, con: 15, int: 8, sag: 8, cha: 8 })).toBe(27)
    expect(pointsDepenses(ARCHER.base)).toBe(2 + 9 + 7 + 2 + 5 + 0)
    expect(baseValide(ARCHER)).toBe(true)
    expect(baseValide({ ...ARCHER, base: { ...ARCHER.base, for: 15 } })).toBe(false) // 32 points
    expect(baseValide({ ...ARCHER, base: { ...ARCHER.base, cha: 7 } })).toBe(false)
  })
  it('4d6 : on garde les trois plus grands', () => {
    const des = [2, 6, 1, 5]
    expect(lancer4d6(() => des.shift()!)).toEqual({ des: [2, 6, 1, 5], total: 13 })
  })
  it('dés : chaque tirage placé une seule fois', () => {
    const b: Brouillon = { ...DEMIR_1, methode: 'des', tirages: [16, 12, 12, 10, 9, 7], base: { for: 12, dex: 12, con: 16, int: 7, sag: 10, cha: 9 } }
    expect(baseValide(b)).toBe(true)
    expect(baseValide({ ...b, base: { ...b.base, cha: 12 } })).toBe(false)
  })
})

describe('RM2-RM3 bonus d’historique et plafond', () => {
  it('+2/+1 ou +1/+1/+1 sur les trois caractéristiques de l’historique seulement', () => {
    expect(bonusValide(DEMIR_1)).toBe(true)
    expect(bonusValide({ ...DEMIR_1, bonus: { int: 1, sag: 1, cha: 1 } })).toBe(true)
    expect(bonusValide({ ...DEMIR_1, bonus: { sag: 2, for: 1 } })).toBe(false)
    expect(bonusValide({ ...DEMIR_1, bonus: { sag: 2, cha: 2 } })).toBe(false)
    expect(bonusValide({ ...DEMIR_1, bonus: { sag: 2 } })).toBe(false)
  })
  it('valeur plafonnée à 20', () => {
    const p = creer({ ...DEMIR_1, methode: 'des', tirages: [18, 12, 12, 10, 9, 7], base: { for: 12, dex: 12, con: 10, int: 7, sag: 18, cha: 9 }, bonus: { sag: 2, int: 1 } })
    expect(valeurs(p).sag).toBe(20)
  })
})

describe('Demir refait au niveau 1', () => {
  const p = creer(DEMIR_1)
  it('fiche valide, au format des exports', () => expect(Personnage.safeParse(p).success).toBe(true))
  it('caractéristiques FOR 13 DEX 10 CON 14 INT 8 SAG 17 CHA 13', () => expect(valeurs(p)).toEqual({ for: 13, dex: 10, con: 14, int: 8, sag: 17, cha: 13 }))
  it('RM4 PV niveau 1 = 8 + CON 2 = 10, PV actuels au maximum', () => { expect(pvMax(p)).toBe(10); expect(p.pv.actuels).toBe(10) })
  it('CA 15 : chemise de mailles 13 + bouclier 2 (équipement A du clerc)', () => expect(classeArmure(p).total).toBe(15))
  it('Vigilant : initiative + maîtrise', () => expect(initiative(p)).toEqual({ total: 2, vigilant: true }))
  it('sauvegardes SAG et CHA maîtrisées', () => { const s = sauvegardes(p); expect([s.sag.bonus, s.cha.bonus]).toEqual([5, 3]) })
  it('compétences : Intuition, Religion (acolyte), Médecine, Persuasion (clerc), Perception (humain)', () =>
    expect(competencesCalculees(p).filter((c) => c.maitrise).map((c) => c.id).sort()).toEqual(['intuition', 'medecine', 'perception', 'persuasion', 'religion']))
  it('sorts : DD 13, attaque +5, 4 préparés sur 4, modifiables jusqu’au repos long', () => {
    expect(incantation(p)).toMatchObject({ dd: 13, attaque: 5 })
    expect(preparation(p).limite).toBe(4)
    expect(p.preparationOuverte).toBe(true)
    expect(sortsAccordes(p)).toEqual([])
  })
  it('équipement A : masse d’armes, symbole sacré équipé, paquetage déballé, 7 + 8 po', () => {
    expect(p.bourse.po).toBe(15)
    expect(p.objets.filter((o) => o.place === 'equipe').map((o) => o.nom)).toEqual(['Chemise de mailles', 'Bouclier', 'Masse d’armes', 'Symbole sacré (amulette)'])
    expect(p.objets.find((o) => o.nom === 'Rations')).toMatchObject({ quantite: 7, place: 'sac' })
    expect(p.objets.find((o) => o.nom === 'Livre de prières')).toBeDefined()
  })
  it('RM24 épingles par défaut : masse d’armes, Flamme sacrée, Injonction', () => {
    const ids = epinglesParDefaut(p)
    expect(ids).toEqual(['arme:o3', 'sort:flamme-sacree', 'sort:injonction'])
  })
  it('langues : commun + 2', () => expect(p.origine.langues).toEqual(['commun', 'elfique', 'nain']))
})

describe('Un guerrier archer elfe sylvestre', () => {
  const p = creer(ARCHER)
  it('fiche valide', () => expect(Personnage.safeParse(p).success).toBe(true))
  it('PV 10 + CON 2 = 12, vitesse 10,5 m (elfe sylvestre)', () => { expect(pvMax(p)).toBe(12); expect(vitesse(p).metres).toBe(10.5) })
  it('CA 15 : cuir clouté 12 + DEX 3 (Archerie ne touche pas la CA)', () => expect(classeArmure(p).total).toBe(15))
  it('arc long : +3 DEX +2 maîtrise +2 Archerie = +7, botte Ralentissement', () => {
    const o = p.objets.find((x) => x.ref === 'arc-long')!
    expect(ligneArme(p, o.id, arme('arc-long')!)).toMatchObject({ annonce: '+7', degats: '1d8 + 3', botte: { nom: 'Ralentissement' } })
  })
  it('détail du calcul : d’où vient chaque bonus (attaque et dégâts)', () => {
    const o = p.objets.find((x) => x.ref === 'arc-long')!
    expect(ligneArme(p, o.id, arme('arc-long')!)).toMatchObject({ detailAttaque: 'Dextérité +3 · maîtrise +2 · Archerie +2', detailDegats: 'Dextérité +3' })
    const magique = { ...p, objets: p.objets.map((x) => (x.id === o.id ? { ...x, magie: { attaque: 1, degats: 1, degatsEnPlus: [{ de: '1d6', type: 'feu' }] } } : x)) }
    expect(ligneArme(magique, o.id, arme('arc-long')!)).toMatchObject({ annonce: '+8', detailAttaque: 'Dextérité +3 · maîtrise +2 · Archerie +2 · magie +1', detailDegats: 'Dextérité +3 · magie +1',
      degats: '1d8 + 4 + 1d6 feu', degatsBase: '1d8 + 4', degatsEnPlus: [{ de: '1d6', type: 'feu' }] })
  })
  it('flèches comptées à l’unité', () => expect(p.objets.find((o) => o.nom === 'Flèches')).toMatchObject({ quantite: 20, poidsKg: 0.025 }))
  it('équipement B de l’historique : 50 po en plus des 11 po du guerrier', () => expect(p.bourse.po).toBe(61))
  it('le lignage sylvestre donne Druidisme', () => expect(sortsAccordes(p).map((s) => s.ref)).toContain('druidisme'))
  it('RM24 : ses armes équipées sont épinglées', () => expect(attaques({ ...p, favoris: { ...p.favoris, epingles: epinglesParDefaut(p), initialises: true } }).favoris.length).toBeGreaterThanOrEqual(3))
})

describe('Un clerc nain, choix de l’espèce', () => {
  const b: Brouillon = { ...DEMIR_1, espece: 'nain', competences: { clerc: ['medecine', 'persuasion'] }, donEspece: null, taille: null }
  const p = creer(b)
  it('PV 8 + 2 + Ténacité 1 = 11, résistance au poison, taille M', () => {
    expect(pvMax(p)).toBe(11)
    expect(resistances(p)).toEqual(['poison'])
    expect(p.origine.taille).toBe('M')
  })
})

it('drakéide rouge : résistance au feu', () => {
  const p = creer({ ...DEMIR_1, espece: 'drakeide', options: { ...DEMIR_1.options, 'ascendance-draconique': 'rouge' }, competences: { clerc: ['medecine', 'persuasion'] }, donEspece: null })
  expect(resistances(p)).toEqual(['feu'])
})

describe('Étape Choix : blocs et RM22', () => {
  it('clerc humain acolyte : ordre divin, compétences, sorts, humain, Initié, langues, équipement', () => {
    const types = blocsDeChoix(DEMIR_1).map((x) => `${x.type}:${'source' in x ? x.source : 'id' in x ? x.id : ''}`)
    expect(types).toEqual(['option:ordre-divin', 'competences:clerc', 'mineurs:', 'prepares:', 'competences:competent', 'don:espece',
      'initie:acolyte', 'langues:', 'equipement:classe', 'equipement:historique'])
  })
  it('les listes de sorts proposées ne sont pas vides (clerc, druide, magicien)', () => {
    const blocs = blocsDeChoix(DEMIR_1)
    const mineurs = blocs.find((x) => x.type === 'mineurs')!, prepares = blocs.find((x) => x.type === 'prepares')!
    expect(mineurs.type === 'mineurs' && mineurs.parmi).toEqual(expect.arrayContaining(['assistance', 'flamme-sacree', 'thaumaturgie', 'lumiere']))
    expect(prepares.type === 'prepares' && prepares.parmi).toEqual(expect.arrayContaining(['soins', 'benediction', 'injonction']))
    for (const l of LISTES_INITIE) { expect(sortsDeListe(l, 0).length, l).toBeGreaterThan(5); expect(sortsDeListe(l, 1).length, l).toBeGreaterThan(10) }
  })
  it('tout est choisi : rien ne bloque', () => {
    for (const bloc of blocsDeChoix(DEMIR_1)) expect(manque(DEMIR_1, bloc), bloc.titre).toBe(0)
    for (const e of [0, 1, 2, 3, 4]) expect(bloquant(DEMIR_1, e)).toBeNull()
  })
  it('le don d’origine de l’historique n’est pas proposé deux fois', () => {
    const don = blocsDeChoix(DEMIR_1).find((x) => x.type === 'don')!
    expect(don.type === 'don' && don.parmi).not.toContain('initie-a-la-magie')
  })
  it('guerrier : style de combat et 3 bottes parmi les armes maîtrisées', () => {
    const bottes = blocsDeChoix(ARCHER).find((x) => x.type === 'bottes')!
    expect(bottes.type === 'bottes' && bottes.nombre).toBe(3)
    expect(bottes.type === 'bottes' && bottes.parmi).toContain('arc-long')
    expect(blocsDeChoix(ARCHER).some((x) => x.type === 'don' && x.source === 'style')).toBe(true)
    expect(blocsDeChoix(ARCHER).some((x) => x.type === 'outil')).toBe(true)
  })
  it('RM22 compétences déjà acquises grisées avec leur raison', () => {
    const m = competencesAcquises(DEMIR_1, 'clerc')
    expect(m.get('religion')).toBe('Acolyte')
    expect(m.get('perception')).toBe('Humain')
    expect(m.has('medecine')).toBe(false)
  })
  it('ce qui manque bloque l’étape', () => {
    expect(bloquant({ ...DEMIR_1, prepares: [] }, 3)).toBe('Encore 4 choix à faire.')
    expect(bloquant({ ...DEMIR_1, nom: ' ' }, 4)).toBe('Donne un nom à ton personnage.')
    expect(bloquant({ ...DEMIR_1, espece: 'tieffelin', taille: null }, 1)).toBe('Choisis la taille.')
  })
})

describe('Équipement de départ', () => {
  it('pièces dans la bourse, objets libres dans le sac', () => {
    const r = equiper([{ pieces: 16, piece: 'po' }, { nom: 'Bourses', quantite: 2 }], CATALOGUE)
    expect(r.bourse.po).toBe(16)
    expect(r.objets).toEqual([{ id: 'o1', ref: null, nom: 'Bourses', quantite: 2, place: 'sac', poidsKg: 0 }])
  })
})

describe('Inspiration héroïque à la création', () => {
  it('un humain (Ingénieux) commence avec l’inspiration, un elfe non', () => {
    expect(creer(DEMIR_1).inspiration).toBe(true)
    expect(creer(ARCHER).inspiration).toBe(false)
  })
})

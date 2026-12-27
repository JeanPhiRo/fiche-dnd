// Lot 9 : le multiclassage (RM40, RM69 à RM72). Demir Clerc 4 → Paladin 1 (maquettes 21), l'exemple du SRD
// (Ensorceleur 3 / Rôdeur 4), un occultiste multiclassé (pacte + table), les dés de vie par type et les non-cumuls.
import { describe, expect, it } from 'vitest'
import equipementJson from '../referentiel/equipement.json'
import { Personnage } from '../src/donnees/personnage'
import type { Objet } from '../src/referentiel/schemas'
import { maitriseDe, maitrisesCompetences, niveauTotal, valeurs } from '../src/regles/caracteristiques'
import { nombreAttaques } from '../src/regles/combat'
import { brouillonVide, creerPersonnage, type Brouillon } from '../src/regles/creation'
import { maitrisesEquipement, pvMax } from '../src/regles/defense'
import { besoinsMontee, choixVide, etapesMontee, manqueMontee, monterNiveau, type ChoixMontee } from '../src/regles/montee'
import { classesPourMontee, gainsMulticlasse } from '../src/regles/multiclassage'
import { depenserDeDeVie, desDeVie, reposLong, ressources, texteDesDeVie } from '../src/regles/repos'
import {
  basculerPreparation, classeDuSort, depenserEmplacement, emplacements, etatPreparation, incantation, incantationPour, niveauLanceur, preparation,
  sortsMineursMax, sortsParClasse, texteEmplacements,
} from '../src/regles/sorts'

const CATALOGUE = equipementJson as Objet[]
const creer = (b: Brouillon) => creerPersonnage(b, CATALOGUE, 'p_test', '2026-12-22T00:00:00.000Z')
const DEMIR_1: Brouillon = {
  ...brouillonVide(), classe: 'clerc', historique: 'acolyte', espece: 'humain', taille: 'M',
  bonus: { sag: 2, cha: 1 }, methode: 'standard', base: { for: 13, dex: 10, con: 14, int: 8, sag: 15, cha: 12 },
  options: { 'ordre-divin': 'protecteur' }, competences: { clerc: ['medecine', 'persuasion'], competent: ['perception'] },
  donEspece: 'vigilant', mineurs: ['assistance', 'flamme-sacree', 'thaumaturgie'],
  prepares: ['benediction', 'injonction', 'soins', 'bouclier-de-la-foi'],
  initie: { acolyte: { liste: 'clerc', mineurs: ['lumiere', 'stabilisation'], sort: 'sanctuaire' } },
  langues: ['elfique', 'nain'], equipementClasse: 'A', equipementHistorique: 'A', nom: 'Demir',
}

// Choix « par défaut » d'une montée (moyenne, premières options), pour la classe voulue.
function choixAuto(p: Personnage, plus: Partial<ChoixMontee> = {}): ChoixMontee {
  const ch: ChoixMontee = { ...choixVide(), ...plus }
  const b = besoinsMontee(p, ch)
  ch.pv = { mode: 'moyenne', valeur: b.moyenne }
  if (b.sousClasse && !ch.sousClasse) ch.sousClasse = b.sousClasse[0]
  const b2 = besoinsMontee(p, ch)
  if (b2.amelioration && !ch.amelioration) ch.amelioration = { don: 'amelioration-de-caracteristique', caracs: ['sag', 'sag'] }
  for (const o of b2.options) ch.options[o.id] ??= o.options[0].id
  if (b2.donStyle && !ch.donStyle) ch.donStyle = b2.donStyle[0]
  if (b2.bottes && !ch.bottes.length) ch.bottes = b2.bottes.parmi.slice(0, b2.bottes.nombre)
  for (const c of b2.competences) ch.competences = { ...(ch.competences ?? {}), [c.source]: c.parmi.slice(0, c.nombre) }
  if (b2.expertise && !ch.expertises?.length) ch.expertises = b2.expertise.parmi.slice(0, b2.expertise.nombre)
  if (b2.mineurs && !ch.mineurs.length) ch.mineurs = b2.mineurs.parmi.slice(0, b2.mineurs.nombre)
  if (b2.prepares && !ch.prepares.length) ch.prepares = b2.prepares.parmi.slice(0, b2.prepares.nombre)
  for (const e of etapesMontee(b2)) expect(manqueMontee(p, b2, e, ch), `niv. ${b2.niveau} étape ${e}`).toBeNull()
  return ch
}
const monter = (p: Personnage, plus: Partial<ChoixMontee> = {}) => monterNiveau(p, choixAuto(p, plus), '2026-12-22T00:00:00.000Z')

let demir4 = creer(DEMIR_1)
for (let n = 2; n <= 4; n++) demir4 = monter(demir4)
const demirPal = monter(demir4, { classe: 'paladin' })

// Un personnage de contrôle à partir de Demir : autres classes et caractéristiques, sans sorts.
const perso = (niveaux: Personnage['niveaux'], caracs: Personnage['caracteristiques'] = { for: 14, dex: 14, con: 14, int: 14, sag: 14, cha: 14 }): Personnage =>
  ({ ...creer(DEMIR_1), caracteristiques: caracs, origine: { ...creer(DEMIR_1).origine, bonus: {} }, niveaux, sorts: [], choix: [] })
const niv = (classe: string, niveau: number, sousClasse: string | null = null) => ({ classe, niveau, sousClasse, pvGagnes: Array(niveau).fill(5) })

describe('RM69 : prérequis du multiclassage', () => {
  it('Demir (FOR 13, CHA 13, SAG 19) peut prendre paladin ; pas magicien (INT 8) ni moine (DEX 10)', () => {
    const l = classesPourMontee(demir4)
    expect(l[0]).toMatchObject({ classe: 'clerc', actuelle: true, possible: true, niveau: 4 })
    expect(l.find((x) => x.classe === 'paladin')).toMatchObject({ possible: true })
    expect(l.find((x) => x.classe === 'magicien')).toMatchObject({ possible: false })
    expect(l.find((x) => x.classe === 'magicien')!.raison).toContain('Intelligence')
    expect(l.find((x) => x.classe === 'moine')!.raison).toContain('tu as 10 en Dextérité')
  })
  it('guerrier : Force OU Dextérité (FOR 12, DEX 14 suffit) ; moine : Dextérité ET Sagesse', () => {
    const p = perso([niv('roublard', 3)], { for: 12, dex: 14, con: 12, int: 10, sag: 12, cha: 10 })
    expect(classesPourMontee(p).find((x) => x.classe === 'guerrier')!.possible).toBe(true)
    expect(classesPourMontee(p).find((x) => x.classe === 'moine')!.possible).toBe(false)
  })
  it('les classes actuelles doivent aussi avoir 13 : un clerc à 12 en Sagesse ne peut rien prendre de nouveau', () => {
    const p = perso([niv('clerc', 3)], { for: 15, dex: 14, con: 12, int: 14, sag: 12, cha: 14 })
    expect(classesPourMontee(p).filter((x) => x.possible).map((x) => x.classe)).toEqual(['clerc'])
    expect(etapesMontee(besoinsMontee(p))[0]).toBe('pv') // pas d'étape « Classe » quand il n'y a pas de choix
  })
})

describe('Demir Clerc 4 → Paladin 1 (maquettes 21)', () => {
  it('niveaux, niveau total, maîtrise et PV (moyenne du d10, pas le maximum)', () => {
    expect(Personnage.safeParse(demirPal).success).toBe(true)
    expect(demirPal.niveaux.map((n) => [n.classe, n.niveau])).toEqual([['clerc', 4], ['paladin', 1]])
    expect(niveauTotal(demirPal)).toBe(5)
    expect(maitriseDe(demirPal)).toBe(3)
    expect(pvMax(demirPal) - pvMax(demir4)).toBe(6 + 2)
  })
  it('étapes : Classe, PV, choix (bottes d’arme), sorts de paladin', () => {
    const b = besoinsMontee(demir4, { classe: 'paladin' })
    expect(b).toMatchObject({ classe: 'paladin', nouvelle: true, niveauClasse: 1, niveau: 5, de: 10, moyenne: 6 })
    expect(etapesMontee(b)).toEqual(['classe', 'pv', 'choix', 'sorts', 'recap'])
    expect(b.bottes?.nombre).toBe(2)
    expect(b.prepares?.nombre).toBe(2)
    expect(b.mineurs).toBeNull()
  })
  it('maîtrises réduites : armes de guerre oui, armures lourdes non ; aucun jet de sauvegarde en plus', () => {
    expect(maitrisesEquipement(demirPal, 'armes')).toContain('guerre')
    // Les armures lourdes viennent de l'Ordre divin Protecteur, pas du paladin : rien de nouveau côté armures.
    expect(maitrisesEquipement(demirPal, 'armures').sort()).toEqual(maitrisesEquipement(demir4, 'armures').sort())
    expect(maitrisesEquipement(monter(perso([niv('magicien', 2, 'evocateur')], { for: 14, dex: 14, con: 14, int: 14, sag: 14, cha: 14 }), { classe: 'paladin' }), 'armures')).not.toContain('lourde')
    expect(gainsMulticlasse('paladin')[0]).toBe('Dé de vie d10')
  })
  it('RM71 : niveau de lanceur 4 + 1 (moitié arrondie au supérieur) = 5 → emplacements 4 · 3 · 2', () => {
    expect(niveauLanceur(demirPal)).toBe(5)
    expect(emplacements(demirPal).map((e) => e.total)).toEqual([4, 3, 2])
  })
  it('RM70 : chaque sort garde sa classe, sa caractéristique et son DD', () => {
    const pal = demirPal.sorts.filter((s) => s.classe === 'paladin')
    expect(pal).toHaveLength(2)
    expect(classeDuSort(demirPal, pal[0].ref)).toBe('paladin')
    expect(classeDuSort(demirPal, 'soins')).toBe('clerc')
    const sag = Math.floor((valeurs(demirPal).sag - 10) / 2), cha = Math.floor((valeurs(demirPal).cha - 10) / 2)
    expect(incantation(demirPal, 'clerc').dd).toBe(8 + sag + 3)
    expect(incantation(demirPal, 'paladin').dd).toBe(8 + cha + 3)
    expect(incantationPour(demirPal, pal[0].ref).dd).toBe(8 + cha + 3)
    expect(preparation(demirPal, 'paladin')).toMatchObject({ limite: 2, prepares: 2 })
    expect(preparation(demirPal, 'clerc')).toMatchObject({ limite: 7, prepares: 7 })
    expect(sortsMineursMax(demirPal)).toBe(4)
  })
  it('RM70 : les sorts de paladin s’arrêtent au niveau 1 ; ceux du clerc au niveau 2', () => {
    const l = sortsParClasse(demirPal)
    expect(Math.max(...l.find((x) => x.classe === 'paladin')!.sorts.map((s) => s.niveau))).toBe(1)
    expect(Math.max(...l.find((x) => x.classe === 'clerc')!.sorts.map((s) => s.niveau))).toBe(2)
  })
  it('RM40 : dés de vie par type, 4d8 + 1d10', () => {
    expect(texteDesDeVie(demirPal)).toBe('4d8 + 1d10')
    const q = depenserDeDeVie({ ...demirPal, pv: { actuels: 10, temporaires: 0 } }, 7, 10)!
    expect(desDeVie(q).groupes).toEqual([{ faces: 8, total: 4, restants: 4 }, { faces: 10, total: 1, restants: 0 }])
    expect(depenserDeDeVie(q, 7, 10)).toBeNull()
    expect(desDeVie(reposLong(q)).restants).toBe(5)
  })
  it('monter ensuite le clerc garde les sorts de paladin à part', () => {
    const q = monter(demirPal, { classe: 'clerc' })
    expect(q.niveaux.map((n) => n.niveau)).toEqual([5, 1])
    expect(preparation(q, 'paladin').prepares).toBe(2)
    expect(preparation(q, 'clerc')).toMatchObject({ limite: 9, prepares: 9 })
    expect(emplacements(q).map((e) => e.total)).toEqual([4, 3, 3])
  })
})

describe('RM70 : préparer un sort des deux listes', () => {
  it('Bénédiction (clerc et paladin) se prépare pour la classe choisie ; la limite est par classe', () => {
    const p = { ...demirPal, sorts: demirPal.sorts.filter((s) => s.ref !== 'benediction'), preparationOuverte: true, preparationClasses: { paladin: { ouverte: true, retraits: 0 } } }
    const pal = demirPal.sorts.find((s) => s.classe === 'paladin')!.ref
    const sansPal = { ...p, sorts: p.sorts.filter((s) => s.ref !== pal) }
    const r = basculerPreparation(sansPal, 'benediction', 'paladin')
    expect(r.ok).toBe(true)
    if (r.ok) expect(classeDuSort(r.perso, 'benediction')).toBe('paladin')
    const plein = basculerPreparation(p, 'benediction', 'paladin')
    expect(plein.ok).toBe(false)
  })
  it('repos long : chaque classe rouvre sa préparation', () => {
    const q = reposLong({ ...demirPal, preparationOuverte: false, preparationClasses: { paladin: { ouverte: false, retraits: 1 } } })
    expect(etatPreparation(q, 'clerc')).toEqual({ ouverte: true, retraits: 0 })
    expect(etatPreparation(q, 'paladin')).toEqual({ ouverte: true, retraits: 0 })
  })
})

describe('RM71 : exemple du SRD et magie de pacte', () => {
  it('Ensorceleur 3 / Rôdeur 4 : niveau de lanceur 5, 4 · 3 · 2', () => {
    const p = perso([niv('ensorceleur', 3, 'sorcellerie-draconique'), niv('rodeur', 4, 'chasseur')])
    expect(niveauLanceur(p)).toBe(5)
    expect(emplacements(p).map((e) => e.total)).toEqual([4, 3, 2])
    const l = sortsParClasse(p)
    expect(Math.max(...l.find((x) => x.classe === 'rodeur')!.sorts.map((s) => s.niveau))).toBe(1)
    expect(Math.max(...l.find((x) => x.classe === 'ensorceleur')!.sorts.map((s) => s.niveau))).toBe(2)
  })
  it('une seule classe à emplacements : sa propre table (Guerrier 5 / Paladin 3 → 3 emplacements du 1er niveau)', () => {
    const p = perso([niv('guerrier', 5, 'champion'), niv('paladin', 3, 'serment-de-devotion')])
    expect(emplacements(p).map((e) => e.total)).toEqual([3])
  })
  it('Occultiste 2 / Ensorceleur 3 : la table de l’ensorceleur plus 2 emplacements de pacte', () => {
    const p = perso([niv('occultiste', 2), niv('ensorceleur', 3, 'sorcellerie-draconique')])
    const e = emplacements(p)
    expect(e.filter((x) => !x.pacte).map((x) => x.total)).toEqual([4, 2])
    expect(e.find((x) => x.pacte)).toMatchObject({ niveau: 1, total: 2 })
    expect(texteEmplacements(p)).toBe('4 · 2 + 2 du 1er niveau (pacte)')
    expect(depenserEmplacement(p, 1, true)).toEqual({ pacte: 1 })
    expect(depenserEmplacement(p, 1, false)).toEqual({ 1: 1 })
  })
})

describe('RM72 : pas de cumul ; ressources de chaque classe', () => {
  it('Guerrier 5 / Paladin 5 : deux attaques, pas trois', () => {
    expect(nombreAttaques(perso([niv('guerrier', 5, 'champion'), niv('paladin', 5, 'serment-de-devotion')]))).toBe(2)
  })
  it('Clerc 3 / Paladin 3 : deux Conduits divins séparés', () => {
    const r = ressources(perso([niv('clerc', 3, 'domaine-de-la-vie'), niv('paladin', 3, 'serment-de-devotion')])).filter((x) => x.id.endsWith('conduit-divin'))
    expect(r.map((x) => x.id)).toEqual(['conduit-divin', 'paladin:conduit-divin'])
    expect(r[1].nom).toBe('Conduit divin (Paladin)')
  })
  it('une compétence de roublard au choix en multiclassage', () => {
    const b = besoinsMontee(demir4, { classe: 'roublard' })
    if (classesPourMontee(demir4).find((x) => x.classe === 'roublard')!.possible) expect(b.competences[0]).toMatchObject({ source: 'multiclassage', nombre: 1 })
    const q = monter(perso([niv('guerrier', 3, 'champion')]), { classe: 'roublard' })
    expect(maitrisesCompetences(q).some((m) => m.source === 'multiclassage')).toBe(true)
    expect(maitrisesEquipement(q, 'armures')).toContain('lourde') // gardée du guerrier
  })
})

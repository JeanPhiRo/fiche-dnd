// Lot 4 : la montée de niveau. Demir refait du niveau 1 au niveau 20 par montées successives (mêmes valeurs
// que les tables du lot 2), Brann du niveau 1 au niveau 5 (mêmes valeurs que la fiche de contrôle),
// et un test par règle (RM5, RM15, RM18, RM34, RM35).
import { describe, expect, it } from 'vitest'
import equipementJson from '../referentiel/equipement.json'
import { Personnage } from '../src/donnees/personnage'
import { chargerTextes, classes, dons } from '../src/referentiel'
import type { Carac, Objet } from '../src/referentiel/schemas'
import { maitriseDe, niveauTotal, valeurs } from '../src/regles/caracteristiques'
import { bottesMax, critiqueSur, nombreAttaques } from '../src/regles/combat'
import { brouillonVide, creerPersonnage, type Brouillon } from '../src/regles/creation'
import { classeArmure, pvMax } from '../src/regles/defense'
import { codeActif } from '../src/regles/effets'
import {
  besoinsMontee, choixVide, copieDe, copieValide, etapesMontee, joursRestants, manqueMontee, monterNiveau, monteeProposee, niveauSelonXp, peutMonter,
  prerequisRemplis, seuilXp, type ChoixMontee,
} from '../src/regles/montee'
import { conduitDivin } from '../src/regles/repos'
import { effetSort, emplacements, incantation, preparation, sortsMineursMax } from '../src/regles/sorts'
import { sort } from '../src/referentiel'
import { BRANN } from './persos/brann'

const CATALOGUE = equipementJson as Objet[]
const creer = (b: Brouillon) => creerPersonnage(b, CATALOGUE, 'p_test', '2026-12-15T00:00:00.000Z')

const DEMIR_1: Brouillon = {
  ...brouillonVide(), classe: 'clerc', historique: 'acolyte', espece: 'humain', taille: 'M',
  bonus: { sag: 2, cha: 1 }, methode: 'standard', base: { for: 13, dex: 10, con: 14, int: 8, sag: 15, cha: 12 },
  options: { 'ordre-divin': 'protecteur' }, competences: { clerc: ['medecine', 'persuasion'], competent: ['perception'] },
  donEspece: 'vigilant', mineurs: ['assistance', 'flamme-sacree', 'thaumaturgie'],
  prepares: ['benediction', 'injonction', 'soins', 'bouclier-de-la-foi'],
  initie: { acolyte: { liste: 'clerc', mineurs: ['lumiere', 'stabilisation'], sort: 'sanctuaire' } },
  langues: ['elfique', 'nain'], equipementClasse: 'A', equipementHistorique: 'A', nom: 'Demir',
}
const BRANN_1: Brouillon = {
  ...brouillonVide(), classe: 'guerrier', historique: 'soldat', espece: 'nain', taille: 'M', bonus: { for: 2, con: 1 }, methode: 'standard',
  base: { for: 15, dex: 13, con: 14, int: 8, sag: 12, cha: 10 }, competences: { guerrier: ['perception', 'survie'] },
  outils: { soldat: ['boite-de-jeux'] }, donStyle: 'defense', bottes: ['epee-longue', 'javeline', 'hache-d-armes'],
  langues: ['nain', 'gobelin'], equipementClasse: 'A', equipementHistorique: 'A', nom: 'Brann',
}

// Choix « par défaut » d'une montée : moyenne, premières options, Sagesse d'abord (sans dépasser 20).
function choixAuto(p: Personnage, plus: Partial<ChoixMontee> = {}): ChoixMontee {
  const ch: ChoixMontee = { ...choixVide(), pv: { mode: 'moyenne', valeur: 0 }, ...plus }
  const b = besoinsMontee(p, ch)
  ch.pv = plus.pv ?? { mode: 'moyenne', valeur: b.moyenne }
  if (b.sousClasse && !ch.sousClasse) ch.sousClasse = b.sousClasse[0]
  const b2 = besoinsMontee(p, ch)
  if (b2.amelioration && !ch.amelioration) {
    const sag = valeurs(p).sag
    ch.amelioration = b2.amelioration.epique ? { don: 'faveur-de-vision-lucide', caracs: ['sag'] }
      : { don: 'amelioration-de-caracteristique', caracs: sag <= 18 ? ['sag', 'sag'] : sag === 19 ? ['sag', 'cha'] : ['cha', 'cha'] }
  }
  for (const o of b2.options) ch.options[o.id] ??= o.options[0].id
  if (b2.donStyle && !ch.donStyle) ch.donStyle = b2.donStyle[0]
  if (b2.bottes && !ch.bottes.length) ch.bottes = b2.bottes.parmi.slice(0, b2.bottes.nombre)
  if (b2.mineurs && !ch.mineurs.length) ch.mineurs = b2.mineurs.parmi.slice(0, b2.mineurs.nombre)
  if (b2.prepares && !ch.prepares.length) ch.prepares = b2.prepares.parmi.slice(0, b2.prepares.nombre)
  for (const e of etapesMontee(b2)) expect(manqueMontee(p, b2, e, ch), `${p.nom} niv. ${b2.niveau} étape ${e}`).toBeNull()
  return ch
}
const monter = (p: Personnage, plus: Partial<ChoixMontee> = {}) => monterNiveau(p, choixAuto(p, plus), '2026-12-15T00:00:00.000Z')

// Demir à chaque niveau, en montant un niveau à la fois depuis la création.
const DEMIRS: Personnage[] = [creer(DEMIR_1)]
for (let n = 2; n <= 20; n++) DEMIRS.push(monter(DEMIRS[n - 2]))
const demir = (n: number) => DEMIRS[n - 1]
const NIVEAUX = Array.from({ length: 20 }, (_, i) => i + 1)

const TABLE_CLERC: Record<number, [number, number, number, number, number[]]> = {
  1: [2, 3, 4, 0, [2]], 2: [2, 3, 5, 2, [3]], 3: [2, 3, 6, 2, [4, 2]], 4: [2, 4, 7, 2, [4, 3]],
  5: [3, 4, 9, 2, [4, 3, 2]], 6: [3, 4, 10, 3, [4, 3, 3]], 7: [3, 4, 11, 3, [4, 3, 3, 1]], 8: [3, 4, 12, 3, [4, 3, 3, 2]],
  9: [4, 4, 14, 3, [4, 3, 3, 3, 1]], 10: [4, 5, 15, 3, [4, 3, 3, 3, 2]], 11: [4, 5, 16, 3, [4, 3, 3, 3, 2, 1]],
  12: [4, 5, 16, 3, [4, 3, 3, 3, 2, 1]], 13: [5, 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]], 14: [5, 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]],
  15: [5, 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]], 16: [5, 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]],
  17: [6, 5, 19, 3, [4, 3, 3, 3, 2, 1, 1, 1, 1]], 18: [6, 5, 20, 4, [4, 3, 3, 3, 3, 1, 1, 1, 1]],
  19: [6, 5, 21, 4, [4, 3, 3, 3, 3, 2, 1, 1, 1]], 20: [6, 5, 22, 4, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
}
// SAG de Demir : 17, puis +2 au niveau 4, +1 au niveau 8 (plafond 20), +1 de faveur au niveau 19 (plafond 30).
const sagDemir = (n: number) => 17 + (n >= 4 ? 2 : 0) + (n >= 8 ? 1 : 0) + (n >= 19 ? 1 : 0)

describe('Demir du niveau 1 au niveau 20 par montées successives', () => {
  it.each(NIVEAUX)('niveau %i : fiche valide, niveau et maîtrise', (n) => {
    expect(Personnage.safeParse(demir(n)).success).toBe(true)
    expect(niveauTotal(demir(n))).toBe(n)
    expect(maitriseDe(demir(n))).toBe(TABLE_CLERC[n][0])
  })
  it.each(NIVEAUX)('niveau %i : PV max = 8 + 5 par niveau après le 1er + CON 2 par niveau, PV actuels au max', (n) => {
    expect(pvMax(demir(n))).toBe(8 + 5 * (n - 1) + 2 * n)
    expect(demir(n).pv.actuels).toBe(pvMax(demir(n)))
  })
  it.each(NIVEAUX)('niveau %i : Sagesse, DD et attaque de sort', (n) => {
    const mod = Math.floor((sagDemir(n) - 10) / 2)
    expect(valeurs(demir(n)).sag).toBe(sagDemir(n))
    expect(incantation(demir(n))).toMatchObject({ dd: 8 + mod + TABLE_CLERC[n][0], attaque: mod + TABLE_CLERC[n][0] })
  })
  it.each(NIVEAUX)('niveau %i : emplacements, Conduit divin, sorts mineurs et préparés tous remplis', (n) => {
    const p = demir(n)
    expect(emplacements(p).map((e) => e.total)).toEqual(TABLE_CLERC[n][4])
    expect(conduitDivin(p).total).toBe(TABLE_CLERC[n][3])
    expect(sortsMineursMax(p)).toBe(TABLE_CLERC[n][1])
    expect(p.sorts.filter((s) => s.source === 'classe' && sort(s.ref)?.niveau === 0).length).toBe(TABLE_CLERC[n][1])
    expect(preparation(p)).toMatchObject({ limite: TABLE_CLERC[n][2], prepares: TABLE_CLERC[n][2], depassement: false })
  })
  it.each(NIVEAUX)('niveau %i : sorts du Domaine de la Vie rangés comme toujours préparés', (n) => {
    const attendu = n < 3 ? 0 : n < 5 ? 4 : n < 7 ? 6 : n < 9 ? 8 : 10
    expect(demir(n).sorts.filter((s) => s.source === 'domaine' && s.toujours && s.prepare).length).toBe(attendu)
  })
  it.each(NIVEAUX)('niveau %i : jamais un sort en double ni d’un niveau sans emplacement', (n) => {
    const refs = demir(n).sorts.map((s) => s.ref)
    expect(new Set(refs).size).toBe(refs.length)
    const max = emplacements(demir(n)).length
    for (const s of demir(n).sorts.filter((x) => x.source === 'classe')) expect(sort(s.ref)!.niveau).toBeLessThanOrEqual(max)
  })
  it('les choix gardent leur niveau (amélioration 4, 8, 12, 16 ; faveur 19 ; Impacts bénis 7)', () => {
    const p = demir(20)
    expect(p.choix.filter((c) => c.type === 'don' && c.ref === 'amelioration-de-caracteristique').map((c) => c.niveau)).toEqual([4, 8, 12, 16])
    expect(p.choix.find((c) => c.source === 'faveur-epique' && c.type === 'don')).toMatchObject({ niveau: 19, ref: 'faveur-de-vision-lucide' })
    expect(p.choix.find((c) => c.source === 'impacts-benis')).toMatchObject({ niveau: 7, type: 'option', ref: 'impact-divin' })
    expect(p.niveaux[0]).toMatchObject({ classe: 'clerc', niveau: 20, sousClasse: 'domaine-de-la-vie' })
    expect(p.niveaux[0].pvGagnes).toEqual([8, ...Array(19).fill(5)])
  })
  // Lot 9 : Demir (SAG 17, FOR 13, CHA 13…) peut se multiclasser : l'étape « Classe » vient en tête.
  it('l’assistant n’affiche que les étapes du niveau atteint', () => {
    expect(etapesMontee(besoinsMontee(demir(1)))).toEqual(['classe', 'pv', 'sorts', 'recap'])
    expect(etapesMontee(besoinsMontee(demir(2)))).toEqual(['classe', 'pv', 'sous-classe', 'sorts', 'recap'])
    expect(etapesMontee(besoinsMontee(demir(3)))).toEqual(['classe', 'pv', 'amelioration', 'sorts', 'recap'])
    expect(etapesMontee(besoinsMontee(demir(6)))).toEqual(['classe', 'pv', 'choix', 'sorts', 'recap'])
    expect(etapesMontee(besoinsMontee(demir(11)))).toEqual(['classe', 'pv', 'amelioration', 'recap'])
    expect(etapesMontee(besoinsMontee(demir(13)))).toEqual(['classe', 'pv', 'recap']) // niveau 14 : rien à choisir
    expect(besoinsMontee(demir(6)).options[0].options.map((o) => o.nom)).toEqual(['Impact divin', 'Incantation puissante'])
  })
})

describe('Brann du niveau 1 au niveau 5 : la fiche de contrôle du lot 2', () => {
  let p = creer(BRANN_1)
  p = monter(p) // 2
  p = monter(p, { sousClasse: 'champion' }) // 3
  p = monter(p, { amelioration: { don: 'amelioration-de-caracteristique', caracs: ['con', 'dex'] }, bottes: ['arc-long'] }) // 4
  p = monter(p) // 5
  const memeEquipement = { ...p, objets: BRANN.objets }
  it('PV 54, CA 19, 2 attaques, critique sur 19, 4 bottes, mêmes caractéristiques', () => {
    expect(pvMax(p)).toBe(pvMax(BRANN))
    expect(pvMax(p)).toBe(54)
    expect(p.pv.actuels).toBe(54)
    expect(classeArmure(memeEquipement).total).toBe(19)
    expect(nombreAttaques(p)).toBe(2)
    expect(critiqueSur(p)).toBe(19)
    expect(bottesMax(p)).toBe(4)
    expect(p.bottes).toEqual(BRANN.bottes)
    expect(valeurs(p)).toEqual(valeurs(BRANN))
    expect(p.niveaux[0].pvGagnes).toEqual(BRANN.niveaux[0].pvGagnes)
  })
  it('Champion niveau 7 : un style de combat en plus, parmi ceux qu’il n’a pas', () => {
    const p7 = monter(monter(p))
    const b = besoinsMontee(monter(p))
    expect(b.donStyle).not.toContain('defense')
    expect(p7.choix.filter((c) => c.type === 'don' && c.source === 'style-de-combat').length).toBe(2)
  })
})

describe('Règles de la montée', () => {
  const d1 = demir(1)
  it('RM5 : seuils d’XP et niveau atteint', () => {
    expect(seuilXp(2)).toBe(300)
    expect(seuilXp(20)).toBe(355000)
    expect(niveauSelonXp(899)).toBe(2)
    expect(niveauSelonXp(355000)).toBe(20)
  })
  it('RM5 : jamais automatique, proposée quand l’XP atteint le seuil ; jalons : toujours possible, jamais signalée', () => {
    expect(peutMonter({ ...d1, xp: 299 })).toBe(false)
    expect(peutMonter({ ...d1, xp: 300 })).toBe(true)
    expect(monteeProposee({ ...d1, xp: 300 })).toBe(true)
    expect(peutMonter({ ...d1, progression: 'jalons', xp: 0 })).toBe(true)
    expect(monteeProposee({ ...d1, progression: 'jalons', xp: 0 })).toBe(false)
    expect(peutMonter({ ...demir(20), progression: 'jalons' })).toBe(false)
  })
  it('RM18 : PV moyenne = dé / 2 + 1 ; jet ou vrai dé : la valeur + CON, au moins 1', () => {
    const b = besoinsMontee(d1)
    expect(b).toMatchObject({ de: 8, moyenne: 5 })
    const jet = monterNiveau(d1, { ...choixAuto(d1), pv: { mode: 'jet', valeur: 8 } })
    expect(pvMax(jet)).toBe(pvMax(d1) + 8 + 2)
    const petit = { ...d1, caracteristiques: { ...d1.caracteristiques, con: 3 } } // CON 3 : −4
    expect(pvMax(monterNiveau(petit, { ...choixAuto(petit), pv: { mode: 'vrai-de', valeur: 1 } })) - pvMax(petit)).toBe(1)
    expect(manqueMontee(d1, b, 'pv', { ...choixVide(), pv: { mode: 'vrai-de', valeur: 9 } })).toMatch(/entre 1 et 8/)
  })
  it('RM18 : les PV actuels gagnent ce que gagne le maximum (blessé, il le reste)', () => {
    const blesse = { ...d1, pv: { actuels: 3, temporaires: 0 } }
    expect(monter(blesse).pv.actuels).toBe(3 + 5 + 2)
  })
  it('RM18 : une CON augmentée compte pour chaque niveau déjà passé', () => {
    const p3 = { ...demir(3), caracteristiques: { ...demir(3).caracteristiques, con: 15 } } // CON 15 → 16 au niveau 4
    const p4 = monter(p3, { amelioration: { don: 'amelioration-de-caracteristique', caracs: ['con', 'sag'] } })
    expect(pvMax(p4) - pvMax(p3)).toBe(5 + 3 + 3) // dé 5 + CON 3, et +1 pour chacun des 3 niveaux d'avant
  })
  it('RM2 : amélioration +2 à une, ou +1 à deux, sans dépasser 20', () => {
    const p = demir(7) // SAG 19
    const b = besoinsMontee(p)
    const ch = (caracs: Carac[]) => ({ ...choixVide(), amelioration: { don: 'amelioration-de-caracteristique', caracs } })
    expect(manqueMontee(p, b, 'amelioration', ch(['sag', 'sag']))).toMatch(/Sagesse ne peut pas dépasser 20/)
    expect(manqueMontee(p, b, 'amelioration', ch(['sag']))).toMatch(/Ajoute \+2 à une caractéristique/)
    expect(manqueMontee(p, b, 'amelioration', ch(['sag', 'con']))).toBeNull()
    expect(manqueMontee(p, b, 'amelioration', { ...choixVide() })).toMatch(/amélioration/)
  })
  it('RM34 : dons généraux selon les prérequis ; faveurs épiques seulement au niveau 19', () => {
    expect(besoinsMontee(demir(3)).amelioration).toEqual({ epique: false, parmi: ['amelioration-de-caracteristique', 'empoigneur'] })
    const faible = { ...demir(3), caracteristiques: { ...demir(3).caracteristiques, for: 12 } } // FOR 12, DEX 10
    expect(besoinsMontee(faible).amelioration!.parmi).toEqual(['amelioration-de-caracteristique'])
    expect(prerequisRemplis(demir(3), dons['faveur-du-destin'], 4)).toBe(false)
    const b19 = besoinsMontee(demir(18))
    expect(b19.amelioration!.epique).toBe(true)
    expect(b19.amelioration!.parmi).toContain('faveur-du-destin')
    expect(b19.amelioration!.parmi).toContain('amelioration-de-caracteristique')
    expect(valeurs(demir(19)).sag).toBe(21) // une faveur dépasse 20
  })
  it('RM34 : un don non répétable déjà pris n’est plus proposé', () => {
    const p = monter(demir(3), { amelioration: { don: 'empoigneur', caracs: ['for'] } })
    expect(valeurs(p).for).toBe(14)
    expect(besoinsMontee(demir(7)).amelioration!.parmi).toContain('empoigneur')
    const p7 = monter(monter(monter(p)))
    expect(besoinsMontee(p7).amelioration!.parmi).not.toContain('empoigneur')
  })
  it('RM15 : sous-classe au niveau 3 ; ses sorts arrivent avec elle et libèrent la place s’ils étaient préparés', () => {
    const d2 = { ...demir(2), sorts: demir(2).sorts } // Bénédiction et Soins préparés depuis la création
    expect(d2.sorts.find((s) => s.ref === 'soins')).toMatchObject({ source: 'classe', toujours: false })
    const b = besoinsMontee(d2, { sousClasse: 'domaine-de-la-vie' })
    expect(b.prepares!.parmi).not.toContain('aide')
    const d3 = monter(d2)
    expect(d3.sorts.filter((s) => s.ref === 'soins')).toEqual([{ ref: 'soins', prepare: true, source: 'domaine', toujours: true }])
    expect(preparation(d3).prepares).toBe(6)
  })
  it('RM13 : sorts de niveau 2 proposés dès le niveau 3, de niveau 3 au niveau 5', () => {
    expect(besoinsMontee(demir(2)).niveauSortMax).toBe(2)
    expect(besoinsMontee(demir(4)).niveauSortMax).toBe(3)
    const niveaux = new Set(besoinsMontee(demir(4)).prepares!.parmi.map((x) => sort(x)!.niveau))
    expect([...niveaux].sort()).toEqual([1, 2, 3])
  })
  it('RM16 : Impacts bénis, Incantation puissante ajoute la Sagesse aux sorts mineurs de Clerc', () => {
    const p = monter(demir(6), { options: { 'impacts-benis': 'incantation-puissante' } })
    expect(codeActif(p, 'incantation-puissante')).toBe(true)
    expect(effetSort(p, sort('flamme-sacree')!).degats).toBe('2d8 + 4')
    expect(effetSort(demir(7), sort('flamme-sacree')!).degats).toBe('2d8')
  })
  it('RM35 : création à un niveau de départ > 1 : XP au seuil, la montée est proposée tout de suite', () => {
    const p = creer({ ...DEMIR_1, niveauDepart: 5 })
    expect(niveauTotal(p)).toBe(1)
    expect(p.xp).toBe(6500)
    expect(monteeProposee(p)).toBe(true)
    expect(creer(DEMIR_1).xp).toBe(0)
  })
  it('RM35 : copie gardée 30 jours, une par niveau', () => {
    const c = copieDe(d1, '2026-12-01T10:00:00.000Z')
    expect(c).toMatchObject({ personnage: d1.id, niveau: 2, fiche: d1 })
    expect(joursRestants(c, new Date('2026-12-15T10:00:00.000Z'))).toBe(16)
    expect(copieValide(c, new Date('2026-12-31T09:00:00.000Z'))).toBe(true)
    expect(copieValide(c, new Date('2026-12-31T11:00:00.000Z'))).toBe(false)
  })
})

describe('Options de sous-classe : texte et sorts (terrains du druide)', () => {
  const aNiveau = (classe: string, sousClasse: string | null, niveau: number) => ({ ...BRANN, choix: [], niveaux: [{ classe, niveau, sousClasse, pvGagnes: [] }] }) as typeof BRANN
  it('chaque choix de montée du SRD a un texte de règle', async () => {
    const t = await chargerTextes('classes')
    const sansTexte: string[] = [], vus: string[] = []
    for (const c of Object.values(classes)) for (const sc of c.sousClasses) for (let n = 1; n < 20; n++) {
      const b = besoinsMontee(aNiveau(c.id, n >= c.sousClasseNiveau ? sc : null, n), { sousClasse: sc })
      for (const cle of [...b.options, ...b.competences].map((o) => o.cle)) { vus.push(cle!); if (!t[cle!]) sansTexte.push(cle!) }
    }
    expect(sansTexte).toEqual([])
    expect(vus).toEqual(expect.arrayContaining(['druide:fureur-elementaire', 'cercle-de-la-terre:sorts-du-cercle-de-la-terre', 'chasseur:proie-du-chasseur', 'sorcellerie-draconique:affinite-elementaire']))
  })
  it('Terres arides : les sorts sont rangés par niveau', () => {
    const b = besoinsMontee(aNiveau('druide', null, 2), { sousClasse: 'cercle-de-la-terre' })
    expect(b.options[0].options.find((o) => o.id === 'terres-arides')?.sorts).toEqual([
      { niveau: 3, ids: ['flou', 'mains-brulantes', 'trait-de-feu'] }, { niveau: 5, ids: ['boule-de-feu'] },
      { niveau: 7, ids: ['fletrissement'] }, { niveau: 9, ids: ['mur-de-pierre'] },
    ])
  })
})

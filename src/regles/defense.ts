// RM4 à RM8 (PV, CA, armure non maîtrisée, jets contre la mort), RM26 (PV temporaires), initiative.
import { armure, classes } from '../referentiel'
import type { Personnage } from '../donnees/personnage'
import { maitriseDe, malusEpuisement, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { bonus, codeActif, effetsActifs, valeurAjustee } from './effets'

// RM4 + RM5 : PV max = somme des PV gagnés par niveau (dé max au niveau 1, moyenne ou jet ensuite) + CON × niveau,
// plus les bonus par niveau (Ténacité naine, Robustesse).
export function pvMax(p: Personnage): number {
  const con = modificateur(valeurs(p).con)
  const des = p.niveaux.reduce((s, n) => s + n.pvGagnes.reduce((a, g) => a + Math.max(1, g + con), 0), 0)
  return valeurAjustee(p, 'pv-max', des + bonus(p, 'pv-max-par-niveau') * niveauTotal(p) + bonus(p, 'pv-max'))
}

export const moyenneDe = (faces: number) => faces / 2 + 1

// Maîtrises d'armes ou d'armures : celles des classes, plus celles des options choisies (ex. Ordre divin : Protecteur).
export function maitrisesEquipement(p: Personnage, domaine: 'armes' | 'armures'): string[] {
  const f = new Set<string>()
  // Lot 9 (RM40) : une classe prise en multiclassage ne donne qu'une partie de ses maîtrises.
  p.niveaux.forEach((n, i) => { const c = classes[n.classe]; for (const x of (i === 0 ? c?.maitrises : c?.multiclassage ?? c?.maitrises)?.[domaine] ?? []) f.add(x) })
  for (const { effet: e } of effetsActifs(p)) if (e.type === 'maitrise' && e.domaine === domaine) for (const v of e.valeurs ?? []) f.add(v)
  return [...f]
}

export const formationArmures = (p: Personnage) => maitrisesEquipement(p, 'armures')

export type DetailCa = { total: number; lignes: { libelle: string; valeur: number }[]; armureNonMaitrisee: string | null }

// RM6 : CA = armure équipée (selon sa catégorie) + bouclier, sinon 10 + DEX.
export function classeArmure(p: Personnage): DetailCa {
  const dex = modificateur(valeurs(p).dex)
  const equipees = p.objets.filter((o) => o.place === 'equipe' && o.ref).map((o) => armure(o.ref!)).filter((a) => !!a)
  const corps = equipees.find((a) => a.categorie !== 'bouclier')
  const bouclier = equipees.find((a) => a.categorie === 'bouclier')
  const formation = formationArmures(p)
  const lignes: DetailCa['lignes'] = []
  // Défense sans armure : barbare 10 + DEX + CON (bouclier permis), moine 10 + DEX + SAG (ni armure ni bouclier).
  const v = valeurs(p)
  const dsaCon = !corps && codeActif(p, 'defense-sans-armure-con') ? modificateur(v.con) : null
  const dsaSag = !corps && !bouclier && codeActif(p, 'defense-sans-armure-sag') ? modificateur(v.sag) : null
  // Lot 8b : Résistance draconique (ensorceleur) 10 + DEX + CHA sans armure (bouclier permis).
  // Lot 8c : Pirouettes éblouissantes (Collège de la Danse) : 10 + DEX + CHA, ni armure ni bouclier.
  const dsaCha = !corps && (codeActif(p, 'defense-sans-armure-cha') || (!bouclier && codeActif(p, 'defense-sans-armure-cha-sans-bouclier'))) ? modificateur(v.cha) : null
  const dsa = [dsaCon !== null ? { libelle: 'Constitution', valeur: dsaCon, titre: 'Défense sans armure' } : null, dsaSag !== null ? { libelle: 'Sagesse', valeur: dsaSag, titre: 'Défense sans armure' } : null,
    dsaCha !== null ? { libelle: 'Charisme', valeur: dsaCha, titre: codeActif(p, 'defense-sans-armure-cha') ? 'Écailles draconiques' : 'Défense sans armure' } : null]
    .filter((x) => x !== null).sort((a, b) => b.valeur - a.valeur)[0]
  if (!corps && dsa && dsa.valeur > 0) lignes.push({ libelle: dsa.titre, valeur: 10 }, { libelle: 'Dextérité', valeur: dex }, { libelle: dsa.libelle, valeur: dsa.valeur })
  else if (!corps) lignes.push({ libelle: 'Sans armure', valeur: 10 }, { libelle: 'Dextérité', valeur: dex })
  else {
    lignes.push({ libelle: corps.nom, valeur: corps.ca })
    if (corps.calculCa === 'dex') lignes.push({ libelle: 'Dextérité', valeur: dex })
    if (corps.calculCa === 'dex-max-2') lignes.push({ libelle: 'Dextérité (max +2)', valeur: Math.min(2, dex) })
  }
  if (bouclier && formation.includes('bouclier')) lignes.push({ libelle: bouclier.nom, valeur: bouclier.ca })
  // Style de combat Défense : +1 en portant une armure.
  const enArmure = corps ? bonus(p, 'ca-en-armure') : 0
  if (enArmure) lignes.push({ libelle: 'Style de combat : Défense', valeur: enArmure })
  // RM32 : bonus de CA des objets magiques équipés.
  for (const o of p.objets) if (o.place === 'equipe' && o.magie?.ca) lignes.push({ libelle: o.nom, valeur: o.magie.ca })
  const nonMaitrisee = [corps, bouclier].find((a) => a && !formation.includes(a.categorie))
  const calcule = lignes.reduce((s, l) => s + l.valeur, 0)
  const total = valeurAjustee(p, 'ca', calcule)
  if (total !== calcule) lignes.push({ libelle: 'Ajustement manuel', valeur: total - calcule })
  return { total, lignes, armureNonMaitrisee: nonMaitrisee?.nom ?? null }
}

// Initiative : DEX, + bonus de maîtrise avec Vigilant, − épuisement.
export function initiative(p: Personnage): { total: number; vigilant: boolean; toucheATout?: number } {
  const vigilant = codeActif(p, 'initiative-maitrise')
  // Lot 8a : Touche-à-tout (barde) s'ajoute à l'initiative, un test de Dextérité sans maîtrise (sauf avec Vigilant).
  const toucheATout = !vigilant && codeActif(p, 'touche-a-tout') ? Math.floor(maitriseDe(p) / 2) : 0
  const calcule = modificateur(valeurs(p).dex) + (vigilant ? maitriseDe(p) : 0) + toucheATout + malusEpuisement(p)
  return { total: valeurAjustee(p, 'initiative', calcule), vigilant, ...(toucheATout ? { toucheATout } : {}) }
}

// RM26 : les dégâts consomment d'abord les PV temporaires.
export function appliquerDegats(p: Personnage, degats: number): Personnage['pv'] {
  const temp = Math.min(p.pv.temporaires, degats)
  return { temporaires: p.pv.temporaires - temp, actuels: Math.max(0, p.pv.actuels - (degats - temp)) }
}

export function appliquerSoins(p: Personnage, soins: number): Personnage['pv'] {
  return { ...p.pv, actuels: Math.min(pvMax(p), p.pv.actuels + soins) }
}

// Les PV temporaires ne se cumulent pas : on garde la plus grande valeur.
export const ajouterTemporaires = (p: Personnage, n: number): Personnage['pv'] => ({ ...p.pv, temporaires: Math.max(p.pv.temporaires, n) })

// RM8 : jets contre la mort. 20 naturel → 1 PV ; 1 naturel → 2 échecs ; 10+ réussite.
export function jetContreLaMort(p: Personnage, d20: number): Pick<Personnage, 'pv' | 'jetsContreLaMort'> & { issue: 'stable' | 'mort' | 'debout' | 'continue' } {
  const j = { ...p.jetsContreLaMort }
  if (d20 === 20) return { pv: { ...p.pv, actuels: 1 }, jetsContreLaMort: { reussites: 0, echecs: 0 }, issue: 'debout' }
  if (d20 === 1) j.echecs = Math.min(3, j.echecs + 2)
  else if (d20 >= 10) j.reussites += 1
  else j.echecs += 1
  const issue = j.echecs >= 3 ? 'mort' : j.reussites >= 3 ? 'stable' : 'continue'
  return { pv: p.pv, jetsContreLaMort: issue === 'stable' ? { reussites: 0, echecs: 0 } : j, issue }
}

// RM12 : après des dégâts en concentration, JS de Constitution DD max(10, moitié des dégâts), plafonné à 30.
export const ddConcentration = (degats: number) => Math.min(30, Math.max(10, Math.floor(degats / 2)))

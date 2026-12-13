// RM4 à RM8 (PV, CA, armure non maîtrisée, jets contre la mort), RM26 (PV temporaires), initiative.
import { armure, classes } from '../referentiel'
import type { Personnage } from '../donnees/personnage'
import { bonusMaitrise, modificateur, niveauTotal, valeurs } from './caracteristiques'

// RM4 + RM5 : PV max = somme des PV gagnés par niveau (dé max au niveau 1, moyenne ou jet ensuite) + CON × niveau.
export function pvMax(p: Personnage): number {
  const con = modificateur(valeurs(p).con)
  return p.niveaux.reduce((s, n) => s + n.pvGagnes.reduce((a, g) => a + Math.max(1, g + con), 0), 0)
}

export const moyenneDe = (faces: number) => faces / 2 + 1

export function formationArmures(p: Personnage): string[] {
  const f = new Set<string>()
  for (const n of p.niveaux) for (const a of classes[n.classe]?.armures ?? []) f.add(a)
  if (p.choix.some((c) => c.type === 'option' && c.ref === 'protecteur')) f.add('lourde')
  return [...f]
}

export type DetailCa = { total: number; lignes: { libelle: string; valeur: number }[]; armureNonMaitrisee: string | null }

// RM6 : CA = armure équipée (selon sa catégorie) + bouclier, sinon 10 + DEX.
export function classeArmure(p: Personnage): DetailCa {
  const dex = modificateur(valeurs(p).dex)
  const equipees = p.objets.filter((o) => o.place === 'equipe' && o.ref).map((o) => armure(o.ref!)).filter((a) => !!a)
  const corps = equipees.find((a) => a.categorie !== 'bouclier')
  const bouclier = equipees.find((a) => a.categorie === 'bouclier')
  const formation = formationArmures(p)
  const lignes: DetailCa['lignes'] = []
  if (!corps) lignes.push({ libelle: 'Sans armure', valeur: 10 }, { libelle: 'Dextérité', valeur: dex })
  else {
    lignes.push({ libelle: corps.nom, valeur: corps.ca })
    if (corps.calculCa === 'dex') lignes.push({ libelle: 'Dextérité', valeur: dex })
    if (corps.calculCa === 'dex-max-2') lignes.push({ libelle: 'Dextérité (max +2)', valeur: Math.min(2, dex) })
  }
  if (bouclier && formation.includes('bouclier')) lignes.push({ libelle: bouclier.nom, valeur: bouclier.ca })
  const nonMaitrisee = [corps, bouclier].find((a) => a && !formation.includes(a.categorie))
  return { total: lignes.reduce((s, l) => s + l.valeur, 0), lignes, armureNonMaitrisee: nonMaitrisee?.nom ?? null }
}

export function initiative(p: Personnage): { total: number; vigilant: boolean } {
  const vigilant = p.choix.some((c) => c.type === 'don' && c.ref === 'vigilant')
  return { total: modificateur(valeurs(p).dex) + (vigilant ? bonusMaitrise(niveauTotal(p)) : 0), vigilant }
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

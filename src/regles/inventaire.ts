// RM19 (charge), RM21 (monnaie), RM38 (alertes).
import type { Personnage } from '../donnees/personnage'
import { armure } from '../referentiel'
import { valeurs } from './caracteristiques'
import { classeArmure } from './defense'

const arrondi = (n: number) => Math.round(n * 10) / 10

export function poids(p: Personnage) {
  const total = (place: 'equipe' | 'sac') => arrondi(p.objets.filter((o) => o.place === place).reduce((s, o) => s + o.poidsKg * o.quantite, 0))
  const equipe = total('equipe')
  const sac = total('sac')
  // Capacité de charge : FOR × 7,5 kg pour une taille P ou M.
  const capacite = valeurs(p).for * 7.5
  return { equipe, sac, total: arrondi(equipe + sac), capacite, surcharge: equipe + sac > capacite }
}

// Vitesse : 9 m (humain) ; −3 m si une armure demande plus de Force ; 1,50 m en surcharge ; −1,50 m par niveau d'épuisement.
export function vitesse(p: Personnage): { metres: number; raisons: string[] } {
  let v = 9
  const raisons: string[] = []
  const lourde = p.objets.filter((o) => o.place === 'equipe' && o.ref).map((o) => armure(o.ref!)).find((a) => a?.force)
  if (lourde && valeurs(p).for < lourde.force!) { v -= 3; raisons.push(`${lourde.nom} : Force ${lourde.force} requise`) }
  if (p.epuisement) { v -= 1.5 * p.epuisement; raisons.push(`Épuisement ${p.epuisement}`) }
  if (poids(p).surcharge) { v = Math.min(v, 1.5); raisons.push('Surcharge') }
  return { metres: Math.max(0, v), raisons }
}

export const formatMetres = (m: number) => `${m.toLocaleString('fr-BE', { maximumFractionDigits: 2 })} m`
export const formatKg = (kg: number) => `${kg.toLocaleString('fr-BE', { maximumFractionDigits: 1 })} kg`

// RM38 : règles non respectées, la plus importante d'abord.
export type Alerte = { id: string; titre: string; texte: string }
export function alertes(p: Personnage): Alerte[] {
  const res: Alerte[] = []
  const ca = classeArmure(p)
  if (ca.armureNonMaitrisee) res.push({ id: 'armure', titre: 'Armure non maîtrisée', texte: `${ca.armureNonMaitrisee} : Désavantage aux jets de Force et de Dextérité, et aucun sort possible.` })
  const w = poids(p)
  if (w.surcharge) res.push({ id: 'surcharge', titre: 'Trop chargé', texte: `${formatKg(w.total)} pour ${formatKg(w.capacite)} au maximum. Ta vitesse est plafonnée à 1,50 m.` })
  return res
}

// RM21 : valeur en pièces de cuivre (1 pp = 10 po, 1 po = 2 pe = 10 pa = 100 pc).
const VALEUR = { pp: 1000, po: 100, pe: 50, pa: 10, pc: 1 } as const
export const enCuivre = (b: Personnage['bourse']) => (Object.keys(VALEUR) as (keyof typeof VALEUR)[]).reduce((s, k) => s + b[k] * VALEUR[k], 0)

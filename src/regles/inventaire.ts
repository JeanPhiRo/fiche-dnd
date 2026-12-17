// RM19 (charge), RM21 (monnaie), RM38 (alertes).
import type { Personnage } from '../donnees/personnage'
import { armure, colonne, especes } from '../referentiel'
import { valeurs } from './caracteristiques'
import { classeArmure } from './defense'
import { bonus, codeActif, niveauDeClasse, valeurAjustee } from './effets'
import { effetsEtats } from './etats'

const arrondi = (n: number) => Math.round(n * 10) / 10

export function poids(p: Personnage) {
  const total = (place: 'equipe' | 'sac') => arrondi(p.objets.filter((o) => o.place === place).reduce((s, o) => s + o.poidsKg * o.quantite, 0))
  const equipe = total('equipe')
  const sac = total('sac')
  // Capacité de charge : FOR × 7,5 kg pour une taille P ou M.
  const capacite = valeurs(p).for * 7.5
  return { equipe, sac, total: arrondi(equipe + sac), capacite, surcharge: equipe + sac > capacite }
}

// Vitesse : celle de l'espèce (+ bonus) ; −3 m si une armure demande plus de Force ; −1,50 m par niveau d'épuisement ;
// 1,50 m en surcharge ; 0 avec certains états (agrippé, entravé…).
export function vitesse(p: Personnage): { metres: number; raisons: string[] } {
  let v = (especes[p.origine.espece]?.vitesse ?? 9) + bonus(p, 'vitesse')
  const raisons: string[] = []
  const portees = p.objets.filter((o) => o.place === 'equipe' && o.ref).map((o) => armure(o.ref!)).filter((a) => !!a)
  // Barbare : Déplacement rapide (+3 m sans armure lourde). Moine : Déplacement sans armure (ni armure ni bouclier).
  if (codeActif(p, 'deplacement-rapide') && !portees.some((a) => a.categorie === 'lourde')) { v += 3; raisons.push('Déplacement rapide : +3 m') }
  const sansArmure = colonne('moine', niveauDeClasse(p, 'moine'), 'deplacement-sans-armure')
  if (codeActif(p, 'deplacement-sans-armure') && sansArmure && !portees.length) { v += sansArmure; raisons.push(`Déplacement sans armure : +${formatMetres(sansArmure)}`) }
  const lourde = portees.find((a) => a.force)
  if (lourde && valeurs(p).for < lourde.force!) { v -= 3; raisons.push(`${lourde.nom} : Force ${lourde.force} requise`) }
  if (p.epuisement) { v -= 1.5 * p.epuisement; raisons.push(`Épuisement ${p.epuisement}`) }
  if (poids(p).surcharge) { v = Math.min(v, 1.5); raisons.push('Surcharge') }
  const nulle = effetsEtats(p).vitesseNulle
  if (nulle.length) { v = 0; raisons.push(`État : ${nulle.join(', ')}`) }
  return { metres: valeurAjustee(p, 'vitesse', Math.max(0, v)), raisons }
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

// RM21 : convertir des pièces (seulement des quantités entières : le reste reste dans la pièce d'origine).
export type Piece = keyof typeof VALEUR
export function convertir(b: Personnage['bourse'], de: Piece, vers: Piece, quantite: number): Personnage['bourse'] | null {
  if (quantite <= 0 || quantite > b[de]) return null
  const cuivre = quantite * VALEUR[de]
  const obtenu = Math.floor(cuivre / VALEUR[vers])
  if (obtenu === 0) return null
  const reste = cuivre - obtenu * VALEUR[vers]
  return { ...b, [de]: b[de] - quantite + reste / VALEUR[de], [vers]: b[vers] + obtenu }
}

// RM21 : « Tout regrouper » jusqu'à l'or (décidé par JeanPhi le 2026-12-15 : pas de platine ni d'électrum).
// Le platine déjà en bourse est gardé tel quel. Valeur totale inchangée.
export function toutRegrouper(b: Personnage['bourse']): Personnage['bourse'] {
  let reste = enCuivre(b) - b.pp * VALEUR.pp
  const r = { pp: b.pp, po: 0, pe: 0, pa: 0, pc: 0 }
  for (const k of ['po', 'pa', 'pc'] as const) { r[k] = Math.floor(reste / VALEUR[k]); reste -= r[k] * VALEUR[k] }
  return r
}

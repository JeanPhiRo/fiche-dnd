// RM11 (épuisement), RM12 (concentration), RM28 (états) : ce que l'app sait calculer ; le reste s'affiche en texte.
import type { Personnage } from '../donnees/personnage'

export type EffetsEtats = {
  desavantageAttaques: string[] // états qui donnent le Désavantage aux jets d'attaque
  desavantageTests: string[] // … aux tests de caractéristique
  vitesseNulle: string[] // … ramènent la vitesse à 0
  echecJsForDex: string[] // … font rater automatiquement les JS de Force et de Dextérité
  neutralise: string[] // … empêchent d'agir (et brisent la concentration)
}

// D'après les définitions du glossaire du SRD 5.2.1. « Neutralisé » est inclus dans Étourdi, Inconscient, Paralysé et Pétrifié.
const TABLE: Record<string, (keyof EffetsEtats)[]> = {
  'a-terre': ['desavantageAttaques'],
  agrippe: ['vitesseNulle'],
  aveugle: ['desavantageAttaques'],
  effraye: ['desavantageAttaques', 'desavantageTests'],
  empoisonne: ['desavantageAttaques', 'desavantageTests'],
  entrave: ['desavantageAttaques', 'vitesseNulle'],
  etourdi: ['neutralise', 'echecJsForDex'],
  inconscient: ['neutralise', 'vitesseNulle', 'echecJsForDex'],
  neutralise: ['neutralise'],
  paralyse: ['neutralise', 'vitesseNulle', 'echecJsForDex'],
  petrifie: ['neutralise', 'vitesseNulle', 'echecJsForDex'],
}

export const ETATS_CALCULES = Object.keys(TABLE)

export function effetsEtats(p: Personnage): EffetsEtats {
  const r: EffetsEtats = { desavantageAttaques: [], desavantageTests: [], vitesseNulle: [], echecJsForDex: [], neutralise: [] }
  for (const e of p.etats) for (const k of TABLE[e] ?? []) r[k].push(e)
  return r
}

// RM12 : un état qui neutralise brise la concentration.
export function appliquerEtat(p: Personnage, etat: string): Personnage {
  if (p.etats.includes(etat)) return p
  const q = { ...p, etats: [...p.etats, etat] }
  return effetsEtats(q).neutralise.length ? { ...q, concentration: null } : q
}
export const retirerEtat = (p: Personnage, etat: string): Personnage => ({ ...p, etats: p.etats.filter((e) => e !== etat) })

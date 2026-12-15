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

// ---------- Lot 5 : états affichés sur Combat et appliqués au lanceur ----------
// Les 14 états du SRD 5.2.1 (l'épuisement est suivi à part, de 0 à 6). Les noms sont ici pour ne pas charger
// le glossaire au démarrage ; son texte arrive à l'ouverture de la feuille.
export const NOMS_ETATS: Record<string, string> = {
  'a-terre': 'À terre', agrippe: 'Agrippé', assourdi: 'Assourdi', aveugle: 'Aveuglé', charme: 'Charmé', effraye: 'Effrayé',
  empoisonne: 'Empoisonné', entrave: 'Entravé', etourdi: 'Étourdi', inconscient: 'Inconscient', invisible: 'Invisible',
  neutralise: 'Neutralisé', paralyse: 'Paralysé', petrifie: 'Pétrifié',
}
export const nomEtat = (id: string) => NOMS_ETATS[id] ?? id

// Ce que l'app applique pour un état, en phrases (feuille de l'état). Vide = texte seul.
const PHRASES: Record<keyof EffetsEtats, string> = {
  desavantageAttaques: 'Désavantage à tes jets d’attaque',
  desavantageTests: 'Désavantage à tes tests de caractéristique',
  vitesseNulle: 'Ta vitesse tombe à 0',
  echecJsForDex: 'Tes sauvegardes de Force et de Dextérité ratent d’office',
  neutralise: 'Tu ne peux plus agir ; ta concentration s’arrête',
}
export const ceQueLAppFait = (etat: string): string[] => (TABLE[etat] ?? []).map((k) => PHRASES[k])

// RM11 : l'épuisement (2024) : −2 par niveau à tous les d20, −1,50 m de vitesse par niveau, mort au niveau 6.
export const EPUISEMENT_MORTEL = 6

// Ce qui pèse sur un jet de d20 : les états qui imposent le désavantage, ou un échec d'office.
export type TypeJet = 'attaque' | 'test' | 'sauvegarde' | 'libre'
export function contrainteJet(p: Personnage, jet: TypeJet, carac?: string): { desavantage: string[]; echec: string[] } {
  const e = effetsEtats(p)
  const noms = (ids: string[]) => [...new Set(ids)].map(nomEtat)
  if (jet === 'attaque') return { desavantage: noms(e.desavantageAttaques), echec: [] }
  if (jet === 'test') return { desavantage: noms(e.desavantageTests), echec: [] }
  if (jet === 'sauvegarde' && (carac === 'for' || carac === 'dex')) return { desavantage: [], echec: noms(e.echecJsForDex) }
  return { desavantage: [], echec: [] }
}

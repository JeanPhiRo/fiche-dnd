// RM11 (épuisement), RM12 (concentration), RM28 (états) : ce que l'app sait calculer ; le reste s'affiche en texte.
import type { Personnage } from '../donnees/personnage'
import type { Mode } from './des'

export type EffetsEtats = {
  avantageAttaques: string[] // états qui donnent l'Avantage aux jets d'attaque
  avantageInitiative: string[] // … au jet d'initiative
  desavantageAttaques: string[] // états qui donnent le Désavantage aux jets d'attaque
  desavantageTests: string[] // … aux tests de caractéristique (l'initiative en est un)
  desavantageInitiative: string[] // … au seul jet d'initiative
  desavantageJsDex: string[] // … aux JS de Dextérité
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
  entrave: ['desavantageAttaques', 'desavantageJsDex', 'vitesseNulle'],
  etourdi: ['neutralise', 'desavantageInitiative', 'echecJsForDex'],
  inconscient: ['neutralise', 'desavantageInitiative', 'vitesseNulle', 'echecJsForDex'],
  invisible: ['avantageAttaques', 'avantageInitiative'],
  neutralise: ['neutralise', 'desavantageInitiative'],
  paralyse: ['neutralise', 'desavantageInitiative', 'vitesseNulle', 'echecJsForDex'],
  petrifie: ['neutralise', 'desavantageInitiative', 'vitesseNulle', 'echecJsForDex'],
}

export const ETATS_CALCULES = Object.keys(TABLE)

export function effetsEtats(p: Personnage): EffetsEtats {
  const r: EffetsEtats = { avantageAttaques: [], avantageInitiative: [], desavantageInitiative: [], desavantageJsDex: [], desavantageAttaques: [], desavantageTests: [], vitesseNulle: [], echecJsForDex: [], neutralise: [] }
  for (const e of p.etats) for (const k of TABLE[e] ?? []) r[k].push(e)
  return r
}

// Retour JeanPhi du 2026-12-18 : un état qui en entraîne un autre.
// INCLUS : l'autre état est affiché (coché, grisé, « inclus par X ») sans être enregistré : il part avec l'état qui l'apporte,
// sauf si le joueur l'avait coché lui-même. Ses effets viennent déjà de TABLE.
export const INCLUS: Record<string, string[]> = { etourdi: ['neutralise'], inconscient: ['neutralise'], paralyse: ['neutralise'], petrifie: ['neutralise'] }
// AJOUTES : l'autre état est vraiment coché et reste ensuite (SRD 2024 : on reste À terre en reprenant conscience).
const AJOUTES: Record<string, string[]> = { inconscient: ['a-terre'] }

/** Les états inclus par un autre et pas cochés eux-mêmes : id → états qui les apportent (dans l'ordre des états du perso). */
export function etatsInclus(p: Personnage): Record<string, string[]> {
  const r: Record<string, string[]> = {}
  for (const e of p.etats) for (const i of INCLUS[e] ?? []) if (!p.etats.includes(i)) (r[i] ??= []).push(e)
  return r
}

// RM12 : un état qui neutralise brise la concentration.
export function appliquerEtat(p: Personnage, etat: string): Personnage {
  if (p.etats.includes(etat)) return p
  const ajout = [etat, ...(AJOUTES[etat] ?? [])].filter((e, i, l) => !p.etats.includes(e) && l.indexOf(e) === i)
  const q = { ...p, etats: [...p.etats, ...ajout] }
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
  avantageAttaques: 'Avantage à tes jets d’attaque',
  avantageInitiative: 'Avantage à ton jet d’initiative',
  desavantageAttaques: 'Désavantage à tes jets d’attaque',
  desavantageTests: 'Désavantage à tes tests de caractéristique',
  desavantageInitiative: 'Désavantage à ton jet d’initiative',
  desavantageJsDex: 'Désavantage à tes sauvegardes de Dextérité',
  vitesseNulle: 'Ta vitesse tombe à 0',
  echecJsForDex: 'Tes sauvegardes de Force et de Dextérité ratent d’office',
  neutralise: 'Tu ne peux plus agir ; ta concentration s’arrête',
}
export const ceQueLAppFait = (etat: string): string[] => [
  ...(TABLE[etat] ?? []).map((k) => PHRASES[k]),
  ...(INCLUS[etat] ?? []).map((e) => `${nomEtat(e)} est inclus : il partira avec cet état`),
  ...(AJOUTES[etat] ?? []).map((e) => `Je coche aussi ${nomEtat(e)}, qui reste quand cet état prend fin`),
]

// RM11 : l'épuisement (2024) : −2 par niveau à tous les d20, −1,50 m de vitesse par niveau, mort au niveau 6.
export const EPUISEMENT_MORTEL = 6

// Ce qui pèse sur un jet de d20 : les états qui donnent l'avantage, le désavantage, ou un échec d'office.
export type TypeJet = 'attaque' | 'test' | 'initiative' | 'sauvegarde' | 'libre'
export type Contrainte = { avantage: string[]; desavantage: string[]; echec: string[] }
export function contrainteJet(p: Personnage, jet: TypeJet, carac?: string): Contrainte {
  const e = effetsEtats(p)
  const r = (avantage: string[], desavantage: string[], echec: string[] = []): Contrainte => {
    const noms = (ids: string[]) => [...new Set(ids)].map(nomEtat)
    return { avantage: noms(avantage), desavantage: noms(desavantage), echec: noms(echec) }
  }
  if (jet === 'attaque') return r(e.avantageAttaques, e.desavantageAttaques)
  if (jet === 'test') return r([], e.desavantageTests)
  if (jet === 'initiative') return r(e.avantageInitiative, [...e.desavantageTests, ...e.desavantageInitiative])
  if (jet === 'sauvegarde' && carac === 'dex') return r([], e.desavantageJsDex, e.echecJsForDex)
  if (jet === 'sauvegarde' && carac === 'for') return r([], [], e.echecJsForDex)
  return r([], [])
}
// SRD : avantage et désavantage s'annulent, quel que soit leur nombre.
export const modeImpose = (c: Contrainte): Mode =>
  !c.avantage.length === !c.desavantage.length ? 'normal' : c.avantage.length ? 'avantage' : 'desavantage'

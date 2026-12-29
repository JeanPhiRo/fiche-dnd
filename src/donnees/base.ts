// La base du téléphone (IndexedDB via Dexie) : les 7 magasins de l'analyse technique v1.1.
// Le POC n'utilise que personnages, parametres et lanceur ; les autres existent déjà pour ne pas migrer.
import Dexie, { type EntityTable } from 'dexie'
import type { Personnage } from './personnage'

export type Parametres = {
  id: 'app'
  theme: 'systeme' | 'clair' | 'sombre'
  dernierExport: string | null
  rappelJours: 7 | 14 | 30
  personnageOuvert: string | null
  // Lot 3 : le brouillon de l'assistant de création, repris à la réouverture.
  brouillonCreation?: unknown
  // Lot 6a : façon de gagner ses PV à la montée de niveau, proposée par défaut dans l'assistant.
  pvMontee?: 'moyenne' | 'jet' | 'vrai-de'
  // 2026-12-18 : fanfare quand une attaque tombe sur 20 (absent = allumé).
  sonVingt?: boolean
  // 2026-12-29 : trombone triste quand une attaque tombe sur 1 (absent = allumé).
  sonUn?: boolean
}
export type Lancer = { id?: number; personnage: string; quand: string; libelle: string; des: number[]; garde: number; total: number }
type Libre = { id: string; [cle: string]: unknown }

// La version d'essai a sa propre base : on peut tout y casser sans toucher aux vrais personnages.
export const NOM_BASE = typeof __ESSAI__ !== 'undefined' && __ESSAI__ ? 'fiche-dnd-essai' : 'fiche-dnd'

export class Base extends Dexie {
  personnages!: EntityTable<Personnage, 'id'>
  campagnes!: EntityTable<Libre, 'id'>
  mesContenus!: EntityTable<Libre, 'id'>
  copiesNiveau!: EntityTable<Libre, 'id'>
  lanceur!: EntityTable<Lancer, 'id'>
  portraits!: EntityTable<Libre, 'id'>
  parametres!: EntityTable<Parametres, 'id'>
  packs!: EntityTable<Libre, 'id'>

  constructor(nom = NOM_BASE) {
    super(nom)
    this.version(1).stores({
      personnages: 'id, nom, modifieLe',
      campagnes: 'id',
      mesContenus: 'id, type',
      copiesNiveau: 'id, personnage, creeLe',
      lanceur: '++id, personnage, quand',
      portraits: 'id',
      parametres: 'id',
    })
    // AT v1.2 : 8e magasin, les packs privés (un document par pack). Montée de version sans perte.
    this.version(2).stores({ packs: 'id' })
  }
}

export const PARAMETRES_DEFAUT: Parametres = { id: 'app', theme: 'systeme', dernierExport: null, rappelJours: 14, personnageOuvert: null }

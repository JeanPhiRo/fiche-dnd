import type { Personnage } from '../../src/donnees/personnage'

// Lot 7 : les persos de contrôle des martiaux (SRD). Tableau standard, PV moyens après le niveau 1.
const base = {
  versionSchema: 1 as const, campagne: null, progression: 'xp' as const, desDeVieDepenses: 0, inspiration: false, epuisement: 0,
  jetsContreLaMort: { reussites: 0, echecs: 0 }, sorts: [], emplacementsDepenses: {}, sortGratuitUtilise: false,
  ressources: {}, etats: [], concentration: null, modifieLe: '2026-12-16T00:00:00.000Z',
  bourse: { pp: 0, po: 20, pe: 0, pa: 0, pc: 0 },
}

// Sacha, roublarde halfeline Voleur niveau 6 (maquettes 18, Expertise). Criminel +2 DEX +1 CON ; niveau 4 : +2 DEX.
export const SACHA: Personnage = {
  ...base, id: 'p_sacha', nom: 'Sacha', xp: 14000,
  caracteristiques: { for: 8, dex: 15, con: 14, int: 12, sag: 13, cha: 10 },
  origine: { historique: 'criminel', espece: 'halfelin', taille: 'P', bonus: { dex: 2, con: 1 }, langues: ['commun', 'halfelin', 'elfique'] },
  niveaux: [{ classe: 'roublard', niveau: 6, sousClasse: 'voleur', pvGagnes: [8, 5, 5, 5, 5, 5] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'roublard', refs: ['acrobaties', 'investigation', 'perception', 'tromperie'] },
    { niveau: 1, type: 'don', source: 'criminel', ref: 'vigilant' },
    { niveau: 1, type: 'expertise', source: 'expertise', refs: ['discretion', 'escamotage'] },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['dex', 'dex'] },
    { niveau: 6, type: 'expertise', source: 'expertise', refs: ['perception', 'acrobaties'] },
  ],
  expertises: ['discretion', 'escamotage', 'perception', 'acrobaties'],
  bottes: ['rapiere', 'arc-court'],
  pv: { actuels: 45, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'armure-de-cuir', nom: 'Armure de cuir', quantite: 1, place: 'equipe', poidsKg: 5 },
    { id: 'o2', ref: 'rapiere', nom: 'Rapière', quantite: 1, place: 'equipe', poidsKg: 1 },
    { id: 'o3', ref: 'arc-court', nom: 'Arc court', quantite: 1, place: 'equipe', poidsKg: 1 },
    { id: 'o4', ref: 'hachette', nom: 'Hachette', quantite: 1, place: 'equipe', poidsKg: 1 },
    { id: 'o5', ref: 'epee-a-deux-mains', nom: 'Épée à deux mains', quantite: 1, place: 'sac', poidsKg: 3 },
  ],
  favoris: { epingles: ['arme:o2', 'arme:o3', 'arme:o4'], retires: [], initialises: true },
  identite: { alignement: 'Chaotique bon', apparence: 'Capuche grise, sourire en coin', histoire: '' },
}

// Korga, barbare goliath Berserker niveau 5. Soldat +2 FOR +1 CON ; niveau 3 : Savoir primal (Perception) ; niveau 4 : +2 FOR.
export const KORGA: Personnage = {
  ...base, id: 'p_korga', nom: 'Korga', xp: 6500,
  caracteristiques: { for: 15, dex: 13, con: 14, int: 8, sag: 12, cha: 10 },
  origine: { historique: 'soldat', espece: 'goliath', taille: 'M', bonus: { for: 2, con: 1 }, langues: ['commun', 'geant', 'orc'] },
  niveaux: [{ classe: 'barbare', niveau: 5, sousClasse: 'voie-du-berserker', pvGagnes: [12, 7, 7, 7, 7] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'barbare', refs: ['nature', 'survie'] },
    { niveau: 1, type: 'don', source: 'soldat', ref: 'sauvagerie-martiale' },
    { niveau: 1, type: 'outils', source: 'soldat', refs: ['boite-de-jeux'] },
    { niveau: 3, type: 'competences', source: 'savoir-primal', refs: ['perception'] },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['for', 'for'] },
  ],
  expertises: [],
  bottes: ['hache-a-deux-mains', 'hachette', 'javeline'],
  pv: { actuels: 55, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'hache-a-deux-mains', nom: 'Hache à deux mains', quantite: 1, place: 'equipe', poidsKg: 3.5 },
    { id: 'o2', ref: 'hachette', nom: 'Hachette', quantite: 4, place: 'equipe', poidsKg: 1 },
    { id: 'o3', ref: 'bouclier', nom: 'Bouclier', quantite: 1, place: 'sac', poidsKg: 3 },
    { id: 'o4', ref: 'cotte-de-mailles', nom: 'Cotte de mailles', quantite: 1, place: 'sac', poidsKg: 27.5 },
  ],
  favoris: { epingles: ['arme:o1', 'arme:o2'], retires: [], initialises: true },
  identite: { alignement: 'Neutre', apparence: 'Tatouages de pierre', histoire: '' },
}

// Lin, moine humain Credo de la Paume niveau 5. Sage +2 SAG +1 CON ; niveau 4 : +2 DEX ; instrument au choix.
export const LIN: Personnage = {
  ...base, id: 'p_lin', nom: 'Lin', xp: 6500,
  caracteristiques: { for: 8, dex: 15, con: 13, int: 10, sag: 14, cha: 12 },
  origine: { historique: 'sage', espece: 'humain', taille: 'M', bonus: { sag: 2, con: 1 }, langues: ['commun', 'elfique', 'nain'] },
  niveaux: [{ classe: 'moine', niveau: 5, sousClasse: 'credo-de-la-paume', pvGagnes: [8, 5, 5, 5, 5] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'moine', refs: ['acrobaties', 'perspicacite'] },
    { niveau: 1, type: 'outils', source: 'moine', refs: ['instrument-de-musique'] },
    { niveau: 1, type: 'don', source: 'sage', ref: 'initie-a-la-magie' },
    { niveau: 1, type: 'competences', source: 'competent', refs: ['athletisme'] },
    { niveau: 1, type: 'don', source: 'espece', ref: 'vigilant' },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['dex', 'dex'] },
  ],
  expertises: [],
  bottes: [],
  pv: { actuels: 38, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'lance', nom: 'Lance', quantite: 1, place: 'equipe', poidsKg: 1.5 },
    { id: 'o2', ref: 'dague', nom: 'Dague', quantite: 5, place: 'equipe', poidsKg: 0.5 },
    { id: 'o3', ref: 'bouclier', nom: 'Bouclier', quantite: 1, place: 'sac', poidsKg: 3 },
  ],
  favoris: { epingles: ['arme:o1', 'special:mains-nues'], retires: [], initialises: true },
  identite: { alignement: 'Loyal bon', apparence: 'Robe safran', histoire: '' },
}

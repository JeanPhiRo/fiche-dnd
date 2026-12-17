import type { Personnage } from '../../src/donnees/personnage'

// Lot 8a : les persos de contrôle des lanceurs (SRD). Tableau standard, PV moyens après le niveau 1.
const base = {
  versionSchema: 1 as const, campagne: null, progression: 'xp' as const, desDeVieDepenses: 0, inspiration: false, epuisement: 0,
  jetsContreLaMort: { reussites: 0, echecs: 0 }, emplacementsDepenses: {}, sortGratuitUtilise: false,
  ressources: {}, etats: [], concentration: null, modifieLe: '2026-12-17T00:00:00.000Z',
  bourse: { pp: 0, po: 20, pe: 0, pa: 0, pc: 0 }, expertises: [] as string[],
}
const classe = (ids: string[], toujours = false) => ids.map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours }))
const domaine = (ids: string[]) => ids.map((ref) => ({ ref, prepare: true, source: 'domaine' as const, toujours: true }))

// Aubin, paladin nain Serment de Dévotion niveau 6. Soldat +2 FOR +1 CON ; niveau 4 : +2 CHA.
export const AUBIN: Personnage = {
  ...base, id: 'p_aubin', nom: 'Aubin', xp: 14000,
  caracteristiques: { for: 15, dex: 10, con: 13, int: 8, sag: 12, cha: 14 },
  origine: { historique: 'soldat', espece: 'nain', taille: 'M', bonus: { for: 2, con: 1 }, langues: ['commun', 'nain', 'geant'] },
  niveaux: [{ classe: 'paladin', niveau: 6, sousClasse: 'serment-de-devotion', pvGagnes: [10, 6, 6, 6, 6, 6] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'paladin', refs: ['persuasion', 'religion'] },
    { niveau: 1, type: 'don', source: 'soldat', ref: 'sauvagerie-martiale' },
    { niveau: 1, type: 'outils', source: 'soldat', refs: ['boite-de-jeux'] },
    { niveau: 2, type: 'don', source: 'style-de-combat', ref: 'defense' },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['cha', 'cha'] },
  ],
  bottes: ['epee-longue', 'javeline'],
  sorts: [
    ...domaine(['bouclier-de-la-foi', 'protection-contre-le-mal-et-le-bien', 'aide', 'zone-de-verite']),
    ...classe(['benediction', 'faveur-divine', 'heroisme', 'injonction', 'restauration-partielle', 'arme-magique']),
  ],
  pv: { actuels: 70, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'cotte-de-mailles', nom: 'Cotte de mailles', quantite: 1, place: 'equipe', poidsKg: 27.5 },
    { id: 'o2', ref: 'bouclier', nom: 'Bouclier', quantite: 1, place: 'equipe', poidsKg: 3 },
    { id: 'o3', ref: 'epee-longue', nom: 'Épée longue', quantite: 1, place: 'equipe', poidsKg: 1.5 },
    { id: 'o4', ref: 'javeline', nom: 'Javeline', quantite: 6, place: 'equipe', poidsKg: 1 },
  ],
  favoris: { epingles: ['arme:o3', 'arme:o4'], retires: [], initialises: true },
  identite: { alignement: 'Loyal bon', apparence: 'Barbe tressée, tabard blanc', histoire: '' },
}

// Vesna, rôdeuse halfeline Chasseur niveau 5. Criminel +2 DEX +1 CON ; niveau 4 : +2 SAG.
export const VESNA: Personnage = {
  ...base, id: 'p_vesna', nom: 'Vesna', xp: 6500,
  caracteristiques: { for: 10, dex: 15, con: 13, int: 8, sag: 14, cha: 12 },
  origine: { historique: 'criminel', espece: 'halfelin', taille: 'P', bonus: { dex: 2, con: 1 }, langues: ['commun', 'halfelin', 'elfique'] },
  niveaux: [{ classe: 'rodeur', niveau: 5, sousClasse: 'chasseur', pvGagnes: [10, 6, 6, 6, 6] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'rodeur', refs: ['nature', 'perception', 'survie'] },
    { niveau: 1, type: 'don', source: 'criminel', ref: 'vigilant' },
    { niveau: 2, type: 'don', source: 'style-de-combat', ref: 'archerie' },
    { niveau: 2, type: 'expertise', source: 'fin-explorateur', refs: ['survie'] },
    { niveau: 3, type: 'option', source: 'proie-du-chasseur', ref: 'fleau-des-colosses' },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['sag', 'sag'] },
  ],
  expertises: ['survie'],
  bottes: ['arc-long', 'epee-courte'],
  sorts: classe(['alarme', 'baies-nourricieres', 'grande-foulee', 'peau-d-ecorce', 'passage-sans-trace', 'frappe-piegeuse']),
  pv: { actuels: 46, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'armure-de-cuir-cloute', nom: 'Armure de cuir clouté', quantite: 1, place: 'equipe', poidsKg: 6.5 },
    { id: 'o2', ref: 'arc-long', nom: 'Arc long', quantite: 1, place: 'equipe', poidsKg: 1 },
    { id: 'o3', ref: 'epee-courte', nom: 'Épée courte', quantite: 1, place: 'equipe', poidsKg: 1 },
  ],
  favoris: { epingles: ['arme:o2', 'arme:o3'], retires: [], initialises: true },
  identite: { alignement: 'Neutre bon', apparence: 'Cape verte, carquois de frêne', histoire: '' },
}

// Orla, druide naine Cercle de la Terre (tempéré) niveau 5, ordre du Mage. Soldat (+2 SAG +1 CON) ; niveau 4 : +2 SAG.
export const ORLA: Personnage = {
  ...base, id: 'p_orla', nom: 'Orla', xp: 6500,
  caracteristiques: { for: 10, dex: 12, con: 14, int: 13, sag: 15, cha: 8 },
  origine: { historique: 'soldat', espece: 'nain', taille: 'M', bonus: { sag: 2, con: 1 }, langues: ['commun', 'nain', 'gnome'] },
  niveaux: [{ classe: 'druide', niveau: 5, sousClasse: 'cercle-de-la-terre', pvGagnes: [8, 5, 5, 5, 5] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'druide', refs: ['medecine', 'perception'] },
    { niveau: 1, type: 'don', source: 'soldat', ref: 'sauvagerie-martiale' },
    { niveau: 1, type: 'outils', source: 'soldat', refs: ['boite-de-jeux'] },
    { niveau: 1, type: 'option', source: 'ordre-primitif', ref: 'mage' },
    { niveau: 3, type: 'option', source: 'sorts-du-cercle-de-la-terre', ref: 'terres-temperees' },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['sag', 'sag'] },
  ],
  bottes: [],
  sorts: [
    ...classe(['druidisme', 'flammes', 'resistance', 'assistance'], true),
    ...classe(['amitie-avec-les-animaux', 'baies-nourricieres', 'enchevetrement', 'mot-de-guerison', 'lueurs-feeriques', 'peau-d-ecorce', 'croissance-d-epines', 'appel-de-la-foudre', 'dissipation-de-la-magie']),
  ],
  pv: { actuels: 38, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'armure-de-cuir', nom: 'Armure de cuir', quantite: 1, place: 'equipe', poidsKg: 5 },
    { id: 'o2', ref: 'bouclier', nom: 'Bouclier', quantite: 1, place: 'equipe', poidsKg: 3 },
    { id: 'o3', ref: 'serpe', nom: 'Serpe', quantite: 1, place: 'equipe', poidsKg: 1 },
  ],
  favoris: { epingles: ['arme:o3'], retires: [], initialises: true },
  identite: { alignement: 'Neutre', apparence: 'Cheveux de mousse', histoire: '' },
}

// Mélo, barde halfelin Collège du Savoir niveau 6. Criminel +2 CHA +1 DEX ; niveau 4 : +2 CHA.
export const MELO: Personnage = {
  ...base, id: 'p_melo', nom: 'Mélo', xp: 14000,
  caracteristiques: { for: 8, dex: 14, con: 13, int: 12, sag: 10, cha: 15 },
  origine: { historique: 'criminel', espece: 'halfelin', taille: 'P', bonus: { cha: 2, dex: 1 }, langues: ['commun', 'halfelin', 'elfique'] },
  niveaux: [{ classe: 'barde', niveau: 6, sousClasse: 'college-du-savoir', pvGagnes: [8, 5, 5, 5, 5, 5] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'barde', refs: ['persuasion', 'representation', 'tromperie'] },
    { niveau: 1, type: 'don', source: 'criminel', ref: 'vigilant' },
    { niveau: 2, type: 'expertise', source: 'expertise', refs: ['persuasion', 'representation'] },
    { niveau: 3, type: 'competences', source: 'maitrises-supplementaires', refs: ['histoire', 'arcanes', 'intuition'] },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['cha', 'cha'] },
  ],
  expertises: ['persuasion', 'representation'],
  bottes: [],
  sorts: [
    ...classe(['lumieres-dansantes', 'illusion-mineure', 'message'], true),
    ...classe(['charme-personne', 'fou-rire', 'heroisme', 'identification', 'couleurs-dansantes', 'detection-des-pensees', 'force-fantasmagorique', 'apaisement-des-emotions', 'clairvoyance', 'lenteur']),
  ],
  pv: { actuels: 39, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'armure-de-cuir', nom: 'Armure de cuir', quantite: 1, place: 'equipe', poidsKg: 5 },
    { id: 'o2', ref: 'dague', nom: 'Dague', quantite: 2, place: 'equipe', poidsKg: 0.5 },
    { id: 'o3', ref: 'instrument-de-musique', nom: 'Luth', quantite: 1, place: 'sac', poidsKg: 1 },
  ],
  favoris: { epingles: ['arme:o2'], retires: [], initialises: true },
  identite: { alignement: 'Chaotique bon', apparence: 'Chapeau à plume', histoire: '' },
}

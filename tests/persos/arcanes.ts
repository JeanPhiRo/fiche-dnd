import type { Personnage } from '../../src/donnees/personnage'

// Lot 8b : les persos de contrôle des lanceurs arcaniques (SRD). Tableau standard, PV moyens après le niveau 1.
const base = {
  versionSchema: 1 as const, campagne: null, progression: 'xp' as const, desDeVieDepenses: 0, inspiration: false, epuisement: 0,
  jetsContreLaMort: { reussites: 0, echecs: 0 }, emplacementsDepenses: {}, sortGratuitUtilise: false,
  ressources: {}, etats: [], concentration: null, modifieLe: '2026-12-20T00:00:00.000Z',
  bourse: { pp: 0, po: 20, pe: 0, pa: 0, pc: 0 }, expertises: [] as string[], bottes: [] as string[],
}
const classe = (ids: string[], toujours = false) => ids.map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours }))
const domaine = (ids: string[]) => ids.map((ref) => ({ ref, prepare: true, source: 'domaine' as const, toujours: true }))
const option = (niveau: number, source: string, ref: string) => ({ niveau, type: 'option' as const, source, ref })

// Ysolde, magicienne humaine Évocatrice niveau 5. Sage +2 INT +1 CON ; niveau 4 : +2 INT (INT 19).
export const YSOLDE: Personnage = {
  ...base, id: 'p_ysolde', nom: 'Ysolde', xp: 6500,
  caracteristiques: { for: 8, dex: 13, con: 14, int: 15, sag: 12, cha: 10 },
  origine: { historique: 'sage', espece: 'humain', taille: 'M', bonus: { int: 2, con: 1 }, langues: ['commun', 'elfique', 'draconique'] },
  niveaux: [{ classe: 'magicien', niveau: 5, sousClasse: 'evocateur', pvGagnes: [6, 4, 4, 4, 4] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'magicien', refs: ['investigation', 'medecine'] },
    { niveau: 1, type: 'don', source: 'sage', ref: 'initie-a-la-magie' },
    { niveau: 1, type: 'don', source: 'humain', ref: 'vigilant' },
    { niveau: 2, type: 'expertise', source: 'expertise', refs: ['arcanes'] },
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['int', 'int'] },
  ],
  expertises: ['arcanes'],
  grimoire: ['armure-du-mage', 'bouclier', 'detection-de-la-magie', 'projectile-magique', 'sommeil', 'vague-tonnante', 'mains-brulantes', 'feuille-morte',
    'foulee-brumeuse', 'rayon-ardent', 'fracassement', 'toile-d-araignee', 'boule-de-feu', 'contresort', 'eclair'],
  sorts: [
    ...classe(['lumiere', 'main-du-mage', 'rayon-de-givre', 'trait-de-feu'], true),
    ...classe(['armure-du-mage', 'bouclier', 'projectile-magique', 'vague-tonnante', 'foulee-brumeuse', 'rayon-ardent', 'toile-d-araignee', 'boule-de-feu', 'contresort']),
  ],
  pv: { actuels: 32, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'dague', nom: 'Dague', quantite: 2, place: 'equipe', poidsKg: 0.5 },
    { id: 'o2', ref: null, nom: 'Grimoire', quantite: 1, place: 'sac', poidsKg: 1.5 },
  ],
  favoris: { epingles: ['sort:boule-de-feu', 'sort:rayon-de-givre'], retires: [], initialises: true },
  identite: { alignement: 'Neutre', apparence: 'Lunettes rondes, doigts tachés d’encre', histoire: '' },
}

// Kael, ensorceleur humain Sorcellerie draconique niveau 6 (affinité feu). Acolyte +2 CHA +1 SAG ; niveau 4 : +2 CHA (CHA 19).
export const KAEL: Personnage = {
  ...base, id: 'p_kael', nom: 'Kael', xp: 14000,
  caracteristiques: { for: 8, dex: 14, con: 13, int: 10, sag: 12, cha: 15 },
  origine: { historique: 'acolyte', espece: 'humain', taille: 'M', bonus: { cha: 2, sag: 1 }, langues: ['commun', 'draconique', 'infernal'] },
  niveaux: [{ classe: 'ensorceleur', niveau: 6, sousClasse: 'sorcellerie-draconique', pvGagnes: [6, 4, 4, 4, 4, 4] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'ensorceleur', refs: ['arcanes', 'intimidation'] },
    { niveau: 1, type: 'don', source: 'acolyte', ref: 'initie-a-la-magie' },
    { niveau: 1, type: 'don', source: 'humain', ref: 'vigilant' },
    option(2, 'metamagie', 'sort-accelere'),
    option(2, 'metamagie', 'sort-jumeau'),
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['cha', 'cha'] },
    option(6, 'affinite-elementaire', 'affinite-feu'),
  ],
  sorts: [
    ...classe(['eruption-ensorcelee', 'lumiere', 'poigne-electrique', 'prestidigitation', 'trait-de-feu'], true),
    ...domaine(['injonction', 'modification-d-apparence', 'orbe-chromatique', 'souffle-du-dragon', 'terreur', 'vol']),
    ...classe(['bouclier', 'mains-brulantes', 'detection-de-la-magie', 'projectile-magique', 'foulee-brumeuse', 'rayon-ardent', 'flou', 'boule-de-feu', 'hate', 'contresort']),
  ],
  pv: { actuels: 38, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'lance', nom: 'Lance', quantite: 1, place: 'equipe', poidsKg: 1.5 },
    { id: 'o2', ref: 'dague', nom: 'Dague', quantite: 2, place: 'equipe', poidsKg: 0.5 },
  ],
  favoris: { epingles: ['sort:boule-de-feu', 'sort:trait-de-feu'], retires: [], initialises: true },
  identite: { alignement: 'Chaotique bon', apparence: 'Écailles cuivrées sur les tempes', histoire: '' },
}

// Morgane, occultiste humaine Protecteur Fiélon niveau 11. Acolyte +2 CHA +1 SAG ;
// niveau 4 : +2 CHA ; niveau 8 : +1 CHA +1 CON (CHA 20).
export const MORGANE: Personnage = {
  ...base, id: 'p_morgane', nom: 'Morgane', xp: 85000,
  caracteristiques: { for: 8, dex: 14, con: 13, int: 12, sag: 10, cha: 15 },
  origine: { historique: 'acolyte', espece: 'humain', taille: 'M', bonus: { cha: 2, sag: 1 }, langues: ['commun', 'infernal', 'abyssal'] },
  niveaux: [{ classe: 'occultiste', niveau: 11, sousClasse: 'protecteur-fielon', pvGagnes: [8, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] }],
  choix: [
    { niveau: 1, type: 'competences', source: 'occultiste', refs: ['arcanes', 'tromperie'] },
    { niveau: 1, type: 'don', source: 'acolyte', ref: 'initie-a-la-magie' },
    { niveau: 1, type: 'don', source: 'humain', ref: 'vigilant' },
    option(1, 'manifestations-occultes', 'pacte-de-la-lame'),
    option(2, 'manifestations-occultes', 'decharge-dechirante'),
    option(2, 'manifestations-occultes', 'armure-d-ombres'),
    option(5, 'manifestations-occultes', 'lame-assoiffee'),
    option(5, 'manifestations-occultes', 'mille-visages'),
    option(7, 'manifestations-occultes', 'vision-du-diable'),
    option(9, 'manifestations-occultes', 'maitre-des-formes'),
    { niveau: 4, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 4, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['cha', 'cha'] },
    { niveau: 8, type: 'don', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique' },
    { niveau: 8, type: 'caracteristique', source: 'amelioration-de-caracteristique', ref: 'amelioration-de-caracteristique', refs: ['cha', 'con'] },
    option(11, 'arcanum-6', 'cercle-de-mort'),
  ],
  sorts: [
    ...classe(['decharge-occulte', 'prestidigitation', 'main-du-mage', 'illusion-mineure'], true),
    ...domaine(['injonction', 'mains-brulantes', 'rayon-ardent', 'suggestion', 'boule-de-feu', 'nuage-nauseabond', 'bouclier-de-feu', 'mur-de-feu', 'fleau-d-insectes', 'quete']),
    ...classe(['malefice', 'charme-personne', 'repli-expeditif', 'contresort', 'dissipation-de-la-magie', 'vol', 'forme-gazeuse', 'terreur', 'imprecation', 'detection-de-la-magie', 'fou-rire']),
  ],
  pv: { actuels: 70, temporaires: 0 },
  objets: [
    { id: 'o1', ref: 'armure-de-cuir', nom: 'Armure de cuir', quantite: 1, place: 'equipe', poidsKg: 5 },
    { id: 'o2', ref: 'serpe', nom: 'Serpe', quantite: 1, place: 'equipe', poidsKg: 1 },
  ],
  favoris: { epingles: ['sort:decharge-occulte'], retires: [], initialises: true },
  identite: { alignement: 'Neutre', apparence: 'Yeux d’ambre, chaîne de fer au poignet', histoire: '' },
}

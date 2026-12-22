// Le document d'un personnage (analyse technique v1.1, Modèle physique). Seules les valeurs saisies
// ou choisies sont stockées : tout le reste est recalculé par le moteur (src/regles).
import { z } from 'zod'
import { Carac } from '../referentiel/schemas'
import { FORMAT } from './format'

const Magie = z.object({
  attaque: z.number().int().optional(),
  degats: z.number().int().optional(),
  ca: z.number().int().optional(),
  sauvegardes: z.partialRecord(Carac, z.number().int()).optional(),
  degatsEnPlus: z.array(z.object({ de: z.string(), type: z.string() })).optional(),
  resistances: z.array(z.string()).optional(),
})
export type Magie = z.infer<typeof Magie>

// « ajuster » : s'ajoute au calcul et le suit ; « remplacer » : fige la valeur.
export const Ajustement = z.object({ mode: z.enum(['ajuster', 'remplacer']), valeur: z.number(), raison: z.string().optional() })
export type Ajustement = z.infer<typeof Ajustement>

export const Personnage = z.object({
  id: z.string(),
  versionSchema: z.literal(1),
  nom: z.string().min(1),
  campagne: z.string().nullable(),
  // 2026-12-19 (RM68) : les campagnes du personnage, avec le niveau où il les a commencées et finies
  // (niveauFin absent = en cours). Absent sur les anciennes fiches : « campagne » en tient lieu.
  campagnes: z.array(z.object({ id: z.string(), niveauDebut: z.number().int().min(1).max(20), niveauFin: z.number().int().min(1).max(20).nullable() })).optional(),
  xp: z.number().int().min(0),
  progression: z.enum(['xp', 'jalons']),
  caracteristiques: z.record(Carac, z.number().int().min(1).max(30)),
  origine: z.object({
    historique: z.string(),
    espece: z.string(),
    taille: z.enum(['P', 'M']),
    bonus: z.partialRecord(Carac, z.number().int()),
    langues: z.array(z.string()),
  }),
  niveaux: z.array(z.object({
    classe: z.string(),
    niveau: z.number().int().min(1).max(20),
    sousClasse: z.string().nullable(),
    pvGagnes: z.array(z.number().int().min(1)),
  })).min(1),
  choix: z.array(z.object({
    niveau: z.number().int(),
    // option : une option d'aptitude ou de trait (Ordre divin, lignage) ; don ; competences ;
    // caracteristique : augmentation d'un don (refs = une caractéristique par +1) ; expertise.
    type: z.enum(['option', 'don', 'competences', 'caracteristique', 'expertise', 'outils']),
    source: z.string(),
    ref: z.string().optional(),
    refs: z.array(z.string()).optional(),
  })),
  expertises: z.array(z.string()),
  bottes: z.array(z.string()),
  pv: z.object({ actuels: z.number().int().min(0), temporaires: z.number().int().min(0) }),
  desDeVieDepenses: z.number().int().min(0),
  // Lot 9 (RM40) : dés de vie dépensés par nombre de faces (« 8 », « 10 ») quand les classes en ont de types différents.
  desDeVieParFaces: z.record(z.string(), z.number().int().min(0)).optional(),
  inspiration: z.boolean(),
  epuisement: z.number().int().min(0).max(6),
  jetsContreLaMort: z.object({ reussites: z.number().int().min(0).max(3), echecs: z.number().int().min(0).max(3) }),
  sorts: z.array(z.object({
    ref: z.string(),
    prepare: z.boolean(),
    source: z.enum(['classe', 'domaine', 'don']),
    toujours: z.boolean(),
    // Lot 9 (RM70) : la classe du sort en multiclassage (absent = première classe lanceuse).
    classe: z.string().optional(),
  })),
  // Clé = niveau d'emplacement ; « pacte » = emplacements de Magie de pacte (occultiste, RM55).
  emplacementsDepenses: z.record(z.string(), z.number().int().min(0)),
  // Lot 8b : emplacements créés avec des points de sorcellerie (perdus au repos long).
  emplacementsCrees: z.record(z.string(), z.number().int().min(0)).optional(),
  // Lot 8b (RM54) : les sorts du grimoire du magicien (niveau 1 et plus).
  grimoire: z.array(z.string()).optional(),
  sortGratuitUtilise: z.boolean(),
  // RM14 : la liste des sorts préparés ne change qu'après un repos long (absent = fermée).
  preparationOuverte: z.boolean().optional(),
  // Lot 8a (RM53) : sorts retirés depuis l'ouverture (paladin, rôdeur, barde… : un seul remplacement).
  retraitsPrepares: z.number().int().optional(),
  // Lot 9 (RM70) : la même chose pour les autres classes lanceuses (la première garde les deux champs ci-dessus).
  preparationClasses: z.record(z.string(), z.object({ ouverte: z.boolean(), retraits: z.number().int() })).optional(),
  bourse: z.object({ pp: z.number().int(), po: z.number().int(), pe: z.number().int(), pa: z.number().int(), pc: z.number().int() }),
  objets: z.array(z.object({
    id: z.string(),
    ref: z.string().nullable(),
    nom: z.string(),
    quantite: z.number().int().min(0),
    place: z.enum(['equipe', 'sac']),
    poidsKg: z.number().min(0),
    prix: z.string().optional(),
    description: z.string().optional(),
    // Objet magique du SRD d'où vient cet objet (pour en lire le texte).
    objetMagique: z.string().optional(),
    // RM32 : propriétés magiques, comptées dès que l'objet est équipé.
    magie: Magie.optional(),
  })),
  ressources: z.record(z.string(), z.number().int().min(0)),
  etats: z.array(z.string()),
  // Lot 7 : modes activés à la main (« rage »), finis à la main ou au repos.
  modes: z.array(z.string()).optional(),
  concentration: z.string().nullable(),
  favoris: z.object({ epingles: z.array(z.string()), retires: z.array(z.string()), initialises: z.boolean().optional() }),
  // RM33 : valeurs modifiées à la main (clé : « ca », « initiative », « competence:perception »…).
  ajustements: z.record(z.string(), Ajustement).optional(),
  identite: z.object({ alignement: z.string(), apparence: z.string(), histoire: z.string(), taille: z.string().optional() }),
  // Lot 6a : identifiant de l'image dans le magasin portraits (facultatif).
  portrait: z.string().optional(),
  modifieLe: z.string(),
})
export type Personnage = z.infer<typeof Personnage>

export { FORMAT }

// Format d'export v1.1 : le même pour un personnage ou pour tout (Réglages).
export const Sauvegarde = z.object({
  format: z.literal(FORMAT),
  versionSchema: z.literal(1),
  exporteLe: z.string(),
  personnages: z.array(Personnage),
  campagnes: z.array(z.object({ id: z.string() }).passthrough()).default([]),
  mesContenus: z.array(z.object({ id: z.string() }).passthrough()).default([]),
  portraits: z.array(z.object({ id: z.string() }).passthrough()).default([]),
  // Lot 6b (RM45) : les éléments de pack qu'utilisent les personnages exportés.
  packs: z.array(z.object({ id: z.string() }).passthrough()).default([]),
})
export type Sauvegarde = z.infer<typeof Sauvegarde>

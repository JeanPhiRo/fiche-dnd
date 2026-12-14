import { z } from 'zod'

export const Carac = z.enum(['for', 'dex', 'con', 'int', 'sag', 'cha'])
export type Carac = z.infer<typeof Carac>

export const Sort = z.object({
  id: z.string(),
  nom: z.string(),
  niveau: z.number().int().min(0).max(9),
  ecole: z.string(),
  classes: z.array(z.string()).min(1),
  incantation: z.string(),
  portee: z.string(),
  composantes: z.string(),
  duree: z.string(),
  concentration: z.boolean(),
  rituel: z.boolean(),
  calcul: z.object({
    type: z.enum(['attaque', 'sauvegarde', 'aucun']),
    carac: Carac.optional(),
    degats: z.object({ de: z.string(), type: z.string(), modificateur: z.boolean() }).optional(),
    soins: z.object({ de: z.string(), modificateur: z.boolean() }).optional(),
    // Dés en plus par niveau d'emplacement au-dessus du niveau du sort (lu dans « Emplacement de niveau supérieur »).
    parNiveau: z.string().optional(),
  }),
})
export type Sort = z.infer<typeof Sort>

// Le texte d'un sort, dans un fichier à part chargé à la demande.
export const TexteSort = z.object({
  texte: z.string().min(20),
  niveauSuperieur: z.string().optional(),
  ameliorationMineure: z.string().optional(),
})
export type TexteSort = z.infer<typeof TexteSort>

export const Arme = z.object({
  id: z.string(),
  nom: z.string(),
  categorie: z.enum(['courante', 'guerre']),
  distance: z.boolean(),
  degats: z.object({ de: z.string(), type: z.string() }),
  proprietes: z.array(z.string()),
  portee: z.tuple([z.number(), z.number()]).optional(),
  botte: z.string(),
  poids: z.string(),
  prix: z.string(),
})
export type Arme = z.infer<typeof Arme>

export const Armure = z.object({
  id: z.string(),
  nom: z.string(),
  categorie: z.enum(['legere', 'intermediaire', 'lourde', 'bouclier']),
  ca: z.number(),
  calculCa: z.enum(['dex', 'dex-max-2', 'fixe', 'bonus']),
  force: z.number().nullable(),
  discretionDesavantage: z.boolean(),
  poids: z.string(),
  prix: z.string(),
})
export type Armure = z.infer<typeof Armure>

export const Etat = z.object({ id: z.string(), nom: z.string(), texte: z.string().min(50) })
export const Aptitude = z.object({ id: z.string(), niveau: z.number(), nom: z.string(), sousClasse: z.string().optional(), texte: z.string() })
export const Competence = z.object({ id: z.string(), nom: z.string(), carac: Carac, description: z.string().min(20) })

const Niveau = z.object({
  niveau: z.number().int().min(1).max(20),
  maitrise: z.number(),
  aptitudes: z.array(z.string()),
  conduit: z.number(),
  mineurs: z.number(),
  prepares: z.number(),
  emplacements: z.array(z.number()),
})
export const Classe = z.object({
  id: z.string(),
  nom: z.string(),
  caracteristiquePrincipale: z.array(Carac),
  deDeVie: z.number(),
  sauvegardes: z.array(Carac),
  competences: z.object({ nombre: z.number(), parmi: z.array(z.string()) }),
  armes: z.array(z.string()),
  armures: z.array(z.string()),
  incantation: z.object({ caracteristique: Carac, focaliseur: z.string(), preparation: z.string() }),
  ordreDivin: z.record(z.string(), z.any()),
  conduitDivin: z.any(),
  progression: z.array(Niveau).length(20),
  sousClasses: z.record(z.string(), z.object({ nom: z.string(), sortsToujoursPrepares: z.record(z.string(), z.array(z.string())), discipleDeLaVie: z.any() })),
})
export type Classe = z.infer<typeof Classe>

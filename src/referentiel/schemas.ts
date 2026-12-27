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
  // Détail de la composante matérielle (« une plume », « un diamant d'une valeur de 300 po »).
  materiel: z.string().optional(),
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
export const Competence = z.object({ id: z.string(), nom: z.string(), carac: Carac })

// ---------- Effets : ce que l'app sait appliquer (6 types de l'AF, plus « special » pour le code dédié) ----------
const Recharge = z.enum(['repos-court', 'repos-long'])
export const Effet = z.discriminatedUnion('type', [
  z.object({ type: z.literal('caracteristique'), choix: z.array(Carac).min(1), valeur: z.number().int(), max: z.number().int(), repartir: z.boolean().optional() }),
  z.object({ type: z.literal('bonus'), cible: z.string(), valeur: z.number() }),
  z.object({
    type: z.literal('maitrise'),
    domaine: z.enum(['competence', 'competence-ou-outil', 'outil', 'armes', 'armures', 'sauvegarde']),
    valeurs: z.array(z.string()).optional(),
    choix: z.number().int().optional(),
    parmi: z.array(z.string()).optional(),
  }),
  // Lot 8b : « a-volonte » = lancé sans emplacement, sans limite (manifestations occultes).
  z.object({ type: z.literal('sort'), sort: z.string(), niveau: z.number().int().optional(), toujoursPrepare: z.boolean().optional(), gratuit: z.enum(['repos-court', 'repos-long', 'a-volonte']).optional() }),
  z.object({ type: z.literal('resistance'), degats: z.string() }),
  z.object({
    type: z.literal('utilisations'),
    // carac : autant que le modificateur de cette caractéristique (minimum 1).
    nombre: z.union([z.number().int(), z.literal('maitrise'), z.object({ colonne: z.string() }), z.object({ parNiveau: z.record(z.string(), z.number().int()) }), z.object({ carac: Carac })]),
    recharge: Recharge,
    reposCourt: z.number().int().optional(),
    // À partir de ce niveau de classe, tout revient aussi au repos court.
    courtDesNiveau: z.number().int().optional(),
  }),
  z.object({ type: z.literal('special'), code: z.string(), nombre: z.number().optional(), valeur: z.number().optional() }),
])
export type Effet = z.infer<typeof Effet>

// Lot 8b (RM56) : une option peut avoir un prérequis (niveau de classe, autre option, texte), un coût et être répétable.
const Option = z.object({
  id: z.string(),
  nom: z.string(),
  description: z.string().optional(),
  effets: z.array(Effet).optional(),
  prerequis: z.object({ niveau: z.number().int().optional(), option: z.string().optional(), texte: z.string().optional() }).optional(),
  cout: z.number().int().optional(),
  repetable: z.boolean().optional(),
})
export type Option = z.infer<typeof Option>
const Trait = z.object({
  id: z.string(),
  nom: z.string(),
  // Trait d'espèce qui arrive à un niveau de personnage (Vol draconique au niveau 5).
  niveau: z.number().int().min(1).max(20).optional(),
  effets: z.array(Effet).optional(),
  options: z.array(Option).optional(),
  // Lot 8b : plusieurs options à choisir. Un nombre : autant à chaque fois que l'aptitude revient dans la table
  // (Métamagie : 2 au niveau 2, 10 et 17) ; une colonne : le total de la table (Manifestations occultes).
  choixMultiples: z.union([z.number().int(), z.object({ colonne: z.string() })]).optional(),
  caracteristiqueIncantation: z.array(Carac).optional(),
})
export const Aptitude = Trait.extend({ niveau: z.number().int().min(1).max(20) })
export type Aptitude = z.infer<typeof Aptitude>

// Une ligne d'équipement de départ : un objet du référentiel, un objet libre, ou des pièces.
export const LigneEquipement = z.union([
  z.object({ ref: z.string(), quantite: z.number().int().min(1), variante: z.string().optional(), precision: z.string().optional() }),
  z.object({ nom: z.string(), quantite: z.number().int().min(1) }),
  z.object({ pieces: z.number().int().min(1), piece: z.enum(['pp', 'po', 'pe', 'pa', 'pc']) }),
])
export type LigneEquipement = z.infer<typeof LigneEquipement>
const Equipement = z.partialRecord(z.enum(['A', 'B', 'C']), z.array(LigneEquipement).min(1))

const Niveau = z.object({
  niveau: z.number().int().min(1).max(20),
  maitrise: z.number().int(),
  aptitudes: z.array(z.object({ id: z.string(), libelle: z.string() })),
  colonnes: z.record(z.string(), z.number()),
  emplacements: z.array(z.number().int()),
})
export const Classe = z.object({
  id: z.string(),
  nom: z.string(),
  caracteristiquePrincipale: z.array(Carac).min(1),
  principaleAuChoix: z.boolean().optional(),
  deDeVie: z.number().int(),
  sauvegardes: z.array(Carac).length(2),
  competences: z.object({ nombre: z.number().int(), parmi: z.array(z.string()) }),
  maitrises: z.object({ armes: z.array(z.string()), armures: z.array(z.string()), outils: z.array(z.string()) }),
  // Lot 9 (RM40) : ce que la classe donne quand on la prend en multiclassage (SRD 5.2.1) ; competences = nombre au choix.
  multiclassage: z.object({ armes: z.array(z.string()), armures: z.array(z.string()), outils: z.array(z.string()), competences: z.number().int().optional() }).optional(),
  // Moine : un outil d'artisan ou un instrument de musique au choix (maîtrise et équipement A).
  outilAuChoix: z.literal('artisan-ou-instrument').optional(),
  equipement: Equipement,
  // Lot 8b : grimoire (magicien, RM54), magie de pacte (occultiste, RM55).
  incantation: z.object({ caracteristique: Carac, focaliseur: z.string(), preparation: z.string(), liste: z.string(), grimoire: z.boolean().optional(), pacte: z.boolean().optional() }).optional(),
  colonnes: z.array(z.object({ id: z.string(), nom: z.string() })),
  sousClasseNiveau: z.number().int(),
  sousClasses: z.array(z.string()).min(1),
  progression: z.array(Niveau).length(20),
  aptitudes: z.array(Aptitude),
})
export type Classe = z.infer<typeof Classe>

export const SousClasse = z.object({
  id: z.string(),
  classe: z.string(),
  nom: z.string(),
  sortsToujoursPrepares: z.record(z.string(), z.array(z.string())).optional(),
  aptitudes: z.array(Aptitude).min(1),
})
export type SousClasse = z.infer<typeof SousClasse>

export const Espece = z.object({
  id: z.string(),
  nom: z.string(),
  type: z.string(),
  description: z.string().optional(), // phrase courte écrite pour l'app (carte de la création)
  tailles: z.array(z.enum(['TP', 'P', 'M', 'G'])).min(1),
  vitesse: z.number(),
  visionDansLeNoir: z.number(),
  traits: z.array(Trait).min(1),
})
export type Espece = z.infer<typeof Espece>

export const Historique = z.object({
  id: z.string(),
  nom: z.string(),
  description: z.string().optional(), // phrase courte écrite pour l'app (carte de la création)
  caracteristiques: z.array(Carac).length(3),
  don: z.object({ id: z.string(), liste: z.string().optional() }),
  competences: z.array(z.string()).length(2),
  outil: z.union([z.object({ ref: z.string() }), z.object({ choix: z.string() })]),
  equipement: Equipement,
})
export type Historique = z.infer<typeof Historique>

export const Don = z.object({
  id: z.string(),
  nom: z.string(),
  categorie: z.enum(['origine', 'general', 'style', 'epique']),
  prerequis: z.array(z.string()),
  repetable: z.boolean(),
  effets: z.array(Effet),
})
export type Don = z.infer<typeof Don>

export const Langue = z.object({ id: z.string(), nom: z.string(), rarete: z.enum(['courante', 'rare']) })
export type Langue = z.infer<typeof Langue>

// Catalogue d'équipement (hors armes et armures) : outils, matériel d'aventurier, montures.
const Prix = z.object({ valeur: z.number().int().min(0), piece: z.enum(['pp', 'po', 'pe', 'pa', 'pc']) })
const Variante = z.object({
  id: z.string(),
  nom: z.string(),
  poidsKg: z.number().min(0).nullable().optional(),
  prix: Prix,
  quantite: z.number().int().optional(),
  rangement: z.string().optional(),
})
export const Objet = z.discriminatedUnion('type', [
  z.object({
    id: z.string(), nom: z.string(), type: z.literal('outil'), categorie: z.enum(['artisan', 'autre']), caracteristique: Carac,
    poidsKg: z.number().min(0).nullable(), prix: Prix.nullable(), variantes: z.array(Variante).optional(),
  }),
  z.object({
    id: z.string(), nom: z.string(), type: z.literal('materiel'), poidsKg: z.number().min(0).nullable(), prix: Prix.nullable(),
    variantes: z.array(Variante).optional(), contenu: z.array(LigneEquipement).optional(),
  }),
  z.object({ id: z.string(), nom: z.string(), type: z.literal('monture'), chargeKg: z.number(), prix: Prix }),
])
export type Objet = z.infer<typeof Objet>

// Objet magique du SRD : nom, catégorie (« Anneau, rare »), texte à la demande (textes/objets-magiques.json).
// `magie` : bonus fixes préremplis (armes, armures, boucliers +N, protection…). Le reste se règle à la main.
export const ObjetMagique = z.object({
  id: z.string(), nom: z.string(), texte: z.string(),
  type: z.enum(['anneau', 'arme', 'armure', 'bouclier', 'munitions', 'baguette', 'baton', 'merveilleux', 'parchemin', 'potion', 'sceptre']),
  categorie: z.string(), harmonisation: z.boolean(), resistanceAuChoix: z.boolean().optional(),
  magie: z.object({ attaque: z.number().optional(), degats: z.number().optional(), ca: z.number().optional(),
    sauvegardes: z.partialRecord(Carac, z.number()).optional() }).optional(),
})
export type ObjetMagique = z.infer<typeof ObjetMagique>

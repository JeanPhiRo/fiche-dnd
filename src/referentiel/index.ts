// Le référentiel SRD 5.2.1 FR, livré avec l'app, en lecture seule.
// Au démarrage : les données dont les calculs ont besoin (sans texte long).
// À la demande : les textes (sorts, aptitudes, origines, objets) et le catalogue d'équipement.
import sortsJson from '../../referentiel/sorts.json'
import armesJson from '../../referentiel/armes.json'
import armuresJson from '../../referentiel/armures.json'
import competencesJson from '../../referentiel/competences.json'
import historiquesJson from '../../referentiel/historiques.json'
import especesJson from '../../referentiel/especes.json'
import donsJson from '../../referentiel/dons.json'
import languesJson from '../../referentiel/langues.json'
import type { Arme, Armure, Classe, Don, Espece, Historique, Langue, Objet, ObjetMagique, Sort, SousClasse, TexteSort } from './schemas'

const index = <T extends { id: string }>(liste: T[]) => new Map(liste.map((x) => [x.id, x]))
const parCle = <T extends { id: string }>(liste: T[]) => Object.fromEntries(liste.map((x) => [x.id, x])) as Record<string, T>

export const sorts = sortsJson as Sort[]
export const armes = armesJson as Arme[]
export const armures = armuresJson as Armure[]
export const competences = competencesJson as { id: string; nom: string; carac: 'for' | 'dex' | 'con' | 'int' | 'sag' | 'cha'; }[]
// Lot 8 : les classes (et leurs sous-classes du SRD) se chargent à la demande, pas au démarrage.
// chargerClasses() est appelé avant d'ouvrir un personnage, la création ou la montée ; classes[] est rempli au fur et à mesure.
export const classes: Record<string, Classe> = {}
export const sousClasses: Record<string, SousClasse> = {}
export const NOMS_CLASSES: Record<string, string> = {
  barbare: 'Barbare', barde: 'Barde', clerc: 'Clerc', druide: 'Druide', ensorceleur: 'Ensorceleur', guerrier: 'Guerrier',
  magicien: 'Magicien', moine: 'Moine', occultiste: 'Occultiste', paladin: 'Paladin', rodeur: 'Rôdeur', roublard: 'Roublard',
}
const fichiersClasses = import.meta.glob<{ default: Classe }>('../../referentiel/classes/*.json')
const fichiersSousClasses = import.meta.glob<{ default: SousClasse }>('../../referentiel/sous-classes/*.json')
const fichier = (liste: Record<string, unknown>, id: string) => Object.keys(liste).find((k) => k.endsWith(`/${id}.json`))
/** Les classes livrées avec l'app (celles qui ont un fichier), dans l'ordre alphabétique. */
export const CLASSES_DISPONIBLES = Object.keys(fichiersClasses).map((k) => k.replace(/^.*\/|\.json$/g, '')).sort()
export const SOUS_CLASSES_SRD = Object.keys(fichiersSousClasses).map((k) => k.replace(/^.*\/|\.json$/g, ''))
export async function chargerClasses(ids: string[] = CLASSES_DISPONIBLES): Promise<void> {
  await Promise.all([...new Set(ids)].filter((id) => !classes[id]).map(async (id) => {
    const f = fichier(fichiersClasses, id)
    if (!f) return
    const c = structuredClone((await fichiersClasses[f]()).default)
    for (const sc of c.sousClasses) {
      const g = fichier(fichiersSousClasses, sc)
      if (g) sousClasses[sc] = (await fichiersSousClasses[g]()).default
    }
    // Sous-classes de pack ou de Mes contenus fusionnées avant le chargement de la classe.
    for (const sc of Object.values(sousClasses)) if (sc.classe === id && !c.sousClasses.includes(sc.id)) c.sousClasses.push(sc.id)
    classes[id] = c
  }))
}
export const historiques: Record<string, Historique> = parCle(historiquesJson as Historique[])
export const especes: Record<string, Espece> = parCle(especesJson as Espece[])
export const dons: Record<string, Don> = parCle(donsJson as Don[])
export const langues = languesJson as Langue[]

const parId = { sorts: index(sorts), armes: index(armes), armures: index(armures) }
// Lot 8b : « œ » est devenu « oe » dans les identifiants (« il-du-mage » → « oeil-du-mage ») ; les anciens restent lisibles.
const ALIAS_SORTS: Record<string, string> = { 'il-du-mage': 'oeil-du-mage', 'mauvais-il': 'mauvais-oeil' }
export const sort = (id: string) => parId.sorts.get(ALIAS_SORTS[id] ?? id)
export const arme = (id: string) => parId.armes.get(id)
export const armure = (id: string) => parId.armures.get(id)

// Valeur d'une colonne de la table de classe (« Conduit divin », « Sorts préparés »…) à un niveau donné.
export const colonne = (classe: string, niveau: number, id: string) => classes[classe]?.progression[niveau - 1]?.colonnes[id] ?? 0

// ---------- Chargé à la demande ----------
// Les textes : une famille par fichier, gardée en mémoire une fois chargée.
export type FamilleTextes = 'classes' | 'origines' | 'equipement' | 'competences' | 'objets-magiques'
const charges: Partial<Record<FamilleTextes, Record<string, string>>> = {}
// Textes apportés par les packs et Mes contenus (lot 6b), ajoutés à ceux du SRD.
const textesEnPlus: Partial<Record<FamilleTextes, Record<string, string>>> = {}
const enCours: Partial<Record<FamilleTextes, Promise<Record<string, string>>>> = {}
const FICHIERS: Record<FamilleTextes, () => Promise<{ default: unknown }>> = {
  classes: () => import('../../referentiel/textes/classes.json'),
  origines: () => import('../../referentiel/textes/origines.json'),
  equipement: () => import('../../referentiel/textes/equipement.json'),
  competences: () => import('../../referentiel/textes/competences.json'),
  'objets-magiques': () => import('../../referentiel/textes/objets-magiques.json'),
}
export const chargerTextes = (f: FamilleTextes) =>
  (enCours[f] ??= FICHIERS[f]().then((m) => (charges[f] = { ...(m.default as Record<string, string>), ...textesEnPlus[f] })))
// Où lire une règle dans les textes des classes, et l'extrait à garder (ex. une option du Conduit divin).
export type Regle = { cle: string; debut?: string; fin?: string }
// Les repères (« Étincelle divine. ») tolèrent la mise en forme des textes : intertitre en gras,
// et « : » à la place du point (« **Étincelle divine :** »).
const echapper = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function reperer(texte: string, marque: string, depuis = 0): number {
  const nom = echapper(marque.replace(/\s*[.:]\s*$/, ''))
  // L'intertitre en gras d'abord : « Renvoi des morts-vivants. » peut aussi apparaître dans la phrase d'introduction.
  for (const motif of [`\\*\\*${nom}\\s*[.:]`, `${nom}\\s*[.:]`]) {
    const re = new RegExp(motif, 'g')
    re.lastIndex = depuis
    const m = re.exec(texte)
    if (m) return m.index
  }
  return -1
}
export function extraitRegle(texte: string, r: Regle): string {
  if (!r.debut) return texte
  const i = reperer(texte, r.debut)
  if (i < 0) return texte
  const j = r.fin ? reperer(texte, r.fin, i + 1) : -1
  return texte.slice(i, j > i ? j : undefined).trim()
}
// Lecture immédiate : undefined tant que la famille n'est pas chargée.
export const texteCharge = (f: FamilleTextes, cle: string) => charges[f]?.[cle] ?? textesEnPlus[f]?.[cle]

// Le texte des sorts (60 % du référentiel) n'est chargé qu'à la première ouverture d'un sort.
let textesSorts: Promise<Record<string, TexteSort>> | null = null
export const chargerTextesSorts = () =>
  (textesSorts ??= import('../../referentiel/textes/sorts.json').then((m) => m.default as Record<string, TexteSort>))
const textesSortsEnPlus: Record<string, TexteSort> = {}
export const texteSort = async (id: string) => textesSortsEnPlus[id] ?? (await chargerTextesSorts())[id]

// ---------- Lot 6b : packs privés et Mes contenus, fusionnés avec le SRD (RM41, RM42) ----------
// Le moteur lit les mêmes listes ; seule la source (badge) dit d'où vient un élément.
export type Source = 'srd' | 'pack' | 'mes-contenus'
const sources = new Map<string, Source>()
export const sourceDe = (id: string): Source => sources.get(id) ?? 'srd'
export type Contenus = { sorts?: Sort[]; sousClasses?: SousClasse[]; historiques?: Historique[]; especes?: Espece[]; dons?: Don[] }
export type Textes = { sorts?: Record<string, TexteSort>; classes?: Record<string, string>; origines?: Record<string, string>; pages?: Record<string, number> }
const pages = new Map<string, number>()
export const pageDe = (id: string) => pages.get(id)

// Les 15 états (texte du glossaire) : seulement pour les lire, pas pour calculer (lot 4 : hors du démarrage).
export type EtatSrd = { id: string; nom: string; texte: string }
let etats: Promise<EtatSrd[]> | null = null
export const chargerEtats = () => (etats ??= import('../../referentiel/etats.json').then((m) => m.default as EtatSrd[]))

// Le catalogue d'équipement (outils, matériel, paquetages, montures) : utile seulement pour ajouter un objet.
let equipement: Promise<Objet[]> | null = null
export const chargerEquipement = () =>
  (equipement ??= import('../../referentiel/equipement.json').then((m) => m.default as Objet[]))

// Les objets magiques du SRD (~250) : seulement pour ajouter un objet au sac (lot 5).
let objetsMagiques: Promise<ObjetMagique[]> | null = null
export const chargerObjetsMagiques = () =>
  (objetsMagiques ??= import('../../referentiel/objets-magiques.json').then((m) => m.default as ObjetMagique[]))

// Pour referentiel/fusion.ts (chargé seulement si un pack ou un contenu existe).
export const interne = { parId, charges, textesEnPlus, textesSortsEnPlus, sources, pages }

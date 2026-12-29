// Lot 3 : création d'un personnage de niveau 1. Le brouillon garde tous les choix de l'assistant ;
// creerPersonnage en fait une fiche ordinaire, que le moteur du lot 2 calcule ensuite (PV, CA, attaques…).
// Aucune valeur calculée n'est stockée, sauf les PV actuels (= PV max à la création).
import type { Personnage } from '../donnees/personnage'
import { arme, armes as ARMES, armure, classes, dons, especes, historiques, langues, sorts as SORTS } from '../referentiel'
import type { Carac, LigneEquipement, Objet } from '../referentiel/schemas'
import { CARACS } from './caracteristiques'
import { seuilXp } from './progression'
import { pvMax } from './defense'
import { codeActif, languesDeRoublard } from './effets'
import { armeDansCategories } from './categories-armes'
import { besoinOptions, type OptionChoix } from './options'

// ---------- RM1 : valeurs de départ ----------
export type Methode = 'standard' | 'points' | 'des'
export const TABLEAU_STANDARD = [15, 14, 13, 12, 10, 8]
// Achat de points (SRD) : 27 points, chaque valeur entre 8 et 15.
export const COUT_POINTS: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }
export const BUDGET_POINTS = 27
export const pointsDepenses = (v: Partial<Record<Carac, number>>) => CARACS.reduce((s, c) => s + (COUT_POINTS[v[c] ?? 8] ?? 0), 0)
// 4d6, on garde les 3 plus grands ; pas de relance.
export const OUTIL_DE_CLASSE = '@outil-de-classe'
// « Un type d'outils d'artisan au choix » (historiques hors SRD, Mes contenus) : les 17 outils d'artisan du SRD.
const OUTILS_ARTISAN = ['materiel-d-alchimiste', 'materiel-de-brasseur', 'materiel-de-calligraphe', 'materiel-de-peintre', 'outils-de-bricoleur', 'outils-de-cartographe',
  'outils-de-charpentier', 'outils-de-cordonnier', 'outils-de-forgeron', 'outils-de-joaillier', 'outils-de-macon', 'outils-de-menuisier', 'outils-de-potier',
  'outils-de-souffleur-de-verre', 'outils-de-tanneur', 'outils-de-tisserand', 'ustensiles-de-cuisinier']

export function lancer4d6(tirer: (faces: number) => number): { des: number[]; total: number } {
  const des = [tirer(6), tirer(6), tirer(6), tirer(6)]
  const garde = [...des].sort((a, b) => b - a).slice(0, 3)
  return { des, total: garde.reduce((s, x) => s + x, 0) }
}

// ---------- Le brouillon ----------
export type ChoixInitie = { liste: string; mineurs: string[]; sort: string | null }
export type Brouillon = {
  etape: number // 0 Classe, 1 Origine, 2 Caractéristiques, 3 Choix, 4 Détails, 5 Récapitulatif
  classe: string | null
  historique: string | null
  espece: string | null
  // RM2 : +2/+1 ou +1/+1/+1 sur les trois caractéristiques de l'historique.
  bonus: Partial<Record<Carac, number>>
  methode: Methode
  // Valeurs de base (avant bonus) ; pour le tableau standard et les dés, une valeur placée par caractéristique.
  base: Partial<Record<Carac, number>>
  tirages: number[] // les 6 totaux obtenus (méthode « des »)
  vraisDes: boolean
  taille: 'P' | 'M' | null
  options: Record<string, string> // trait ou aptitude → option choisie (lignage, ordre divin…)
  competences: Record<string, string[]> // source (classe, trait d'espèce, don Doué) → compétences
  outils: Record<string, string[]> // source → outils (Doué, outil au choix de l'historique)
  donEspece: string | null // humain, Polyvalent : un don d'origine
  donStyle: string | null // guerrier : un don de style de combat
  bottes: string[]
  // Lot 7 : roublard, Expertise (deux compétences maîtrisées). Absent dans les brouillons d'avant.
  expertises?: string[]
  mineurs: string[]
  prepares: string[]
  // Lot 8b : options à choix multiples (manifestations occultes) ; grimoire du magicien (6 sorts du 1er niveau).
  multiples?: Record<string, string[]>
  grimoire?: string[]
  initie: Record<string, ChoixInitie> // source du don Initié à la magie (historique, humain) → ses sorts
  langues: string[] // en plus du commun
  langueClasse?: string | null // roublard : une langue de plus, dans toutes les tables
  equipementClasse: 'A' | 'B' | null
  equipementHistorique: 'A' | 'B' | null
  nom: string
  alignement: string
  apparence: string
  // Lot 4 (RM35) : niveau de départ ; au-delà de 1, l'app enchaîne les montées juste après la création.
  niveauDepart?: number
}

export const brouillonVide = (): Brouillon => ({
  etape: 0, classe: null, historique: null, espece: null, bonus: {}, methode: 'standard', base: {}, tirages: [], vraisDes: false,
  taille: null, options: {}, competences: {}, outils: {}, donEspece: null, donStyle: null, bottes: [], expertises: [], mineurs: [], prepares: [],
  initie: {}, langues: [], equipementClasse: null, equipementHistorique: null, nom: '', alignement: '', apparence: '', niveauDepart: 1,
})

// Les valeurs à placer selon la méthode (tableau standard ou tirages).
export const valeursAPlacer = (b: Brouillon) => (b.methode === 'standard' ? TABLEAU_STANDARD : b.methode === 'des' ? b.tirages : [])

// RM2 : bonus valides ?
export function bonusValide(b: Brouillon): boolean {
  const h = b.historique ? historiques[b.historique] : undefined
  if (!h) return false
  const v = Object.entries(b.bonus).filter(([, x]) => x).map(([c, x]) => ({ c: c as Carac, x: x! }))
  if (v.some(({ c }) => !h.caracteristiques.includes(c))) return false
  const t = v.map(({ x }) => x).sort().join(',')
  return t === '1,2' || t === '1,1,1'
}

// Les caractéristiques de base sont-elles complètes et permises ?
export function baseValide(b: Brouillon): boolean {
  const vals = CARACS.map((c) => b.base[c])
  if (vals.some((x) => x === undefined)) return false
  if (b.methode === 'points') return vals.every((x) => x! >= 8 && x! <= 15) && pointsDepenses(b.base) <= BUDGET_POINTS
  // Tableau ou dés : chaque valeur utilisée une seule fois.
  const reste = [...valeursAPlacer(b)]
  for (const x of vals) { const i = reste.indexOf(x!); if (i < 0) return false; reste.splice(i, 1) }
  return true
}
// RM3 : valeur finale, plafonnée à 20.
export const valeurFinale = (b: Brouillon, c: Carac) => Math.min(20, (b.base[c] ?? 8) + (b.bonus[c] ?? 0))

// ---------- Ce qu'il reste à choisir (étape Choix), selon la classe et l'origine ----------
export type BlocDeChoix =
  | { type: 'option'; id: string; titre: string; options: { id: string; nom: string }[] }
  | { type: 'competences'; source: string; titre: string; nombre: number; parmi: string[]; outils?: boolean }
  | { type: 'outil'; source: string; titre: string; parmi: string[] }
  | { type: 'expertise'; titre: string; nombre: number }
  | { type: 'don'; source: 'espece' | 'style'; titre: string; parmi: string[] }
  | { type: 'bottes'; titre: string; nombre: number; parmi: string[] }
  | { type: 'mineurs' | 'prepares' | 'grimoire'; titre: string; nombre: number; parmi: string[] }
  | { type: 'multiples'; id: string; titre: string; nombre: number; options: OptionChoix[] }
  | { type: 'initie'; source: string; titre: string; liste: string | null }
  | { type: 'langue-classe'; titre: string; parmi: string[] }
  | { type: 'langues'; titre: string; nombre: number; parmi: string[] }
  | { type: 'equipement'; source: 'classe' | 'historique'; titre: string; options: { id: 'A' | 'B'; lignes: LigneEquipement[] }[] }

const COMPETENCES_TOUTES = ['acrobaties', 'arcanes', 'athletisme', 'discretion', 'dressage', 'escamotage', 'histoire', 'intimidation', 'intuition',
  'investigation', 'medecine', 'nature', 'perception', 'persuasion', 'religion', 'representation', 'survie', 'tromperie']
// Les sorts du référentiel nomment leurs classes en toutes lettres (« Clerc », « Rôdeur ») ; les listes ont un id (« clerc », « rodeur »).
const idListe = (nom: string) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const sortsDeListe = (liste: string, niveau: number) => SORTS.filter((s) => s.niveau === niveau && s.classes.some((c) => idListe(c) === liste)).map((s) => s.id)
export const LISTES_INITIE = ['clerc', 'druide', 'magicien']

const codeDeClasse = (c: (typeof classes)[string], code: string) => c.aptitudes.some((a) => a.niveau === 1 && a.effets?.some((x) => x.type === 'special' && x.code === code))

export function blocsDeChoix(b: Brouillon, outilsConnus: string[] = []): BlocDeChoix[] {
  const c = b.classe ? classes[b.classe] : undefined
  const h = b.historique ? historiques[b.historique] : undefined
  const e = b.espece ? especes[b.espece] : undefined
  if (!c || !h || !e) return []
  const blocs: BlocDeChoix[] = []
  // Classe : options d'aptitudes de niveau 1 (Ordre divin), style, compétences, bottes, sorts.
  for (const a of c.aptitudes.filter((x) => x.niveau === 1)) {
    if (a.choixMultiples !== undefined) {
      const bo = besoinOptions(c.id, a, 1, [], b.mineurs, b.multiples?.[a.id] ?? [])
      blocs.push({ type: 'multiples', id: a.id, titre: a.nom, nombre: bo.nombre, options: bo.options })
      continue
    }
    if (a.options?.length) blocs.push({ type: 'option', id: a.id, titre: a.nom, options: a.options.map((o) => ({ id: o.id, nom: o.nom })) })
    if (a.effets?.some((x) => x.type === 'special' && x.code === 'don-style'))
      blocs.push({ type: 'don', source: 'style', titre: 'Style de combat', parmi: Object.values(dons).filter((d) => d.categorie === 'style').map((d) => d.id) })
  }
  blocs.push({ type: 'competences', source: c.id, titre: `Compétences (${c.nom})`, nombre: c.competences.nombre, parmi: c.competences.parmi })
  const nbBottes = c.progression[0].colonnes['bottes-d-arme'] ?? 0
  if (nbBottes) blocs.push({ type: 'bottes', titre: 'Bottes d’arme', nombre: nbBottes, parmi: armesMaitrisees(c.maitrises.armes) })
  if (c.incantation) {
    const col = c.progression[0].colonnes
    // Thaumaturge (clerc), Mage (druide) : un sort mineur de plus si l'option est choisie.
    const enPlus = c.aptitudes.filter((a) => a.niveau === 1).flatMap((a) => a.options ?? [])
      .filter((o) => Object.values(b.options).includes(o.id) && o.effets?.some((x) => x.type === 'special' && x.code === 'sort-mineur-en-plus')).length
    if (col['sorts-mineurs']) blocs.push({ type: 'mineurs', titre: 'Sorts mineurs', nombre: col['sorts-mineurs'] + enPlus, parmi: sortsDeListe(c.incantation.liste ?? c.id, 0) })
    // RM54 : le magicien choisit 6 sorts du 1er niveau pour son grimoire, puis prépare 4 d'entre eux.
    if (c.incantation.grimoire) blocs.push({ type: 'grimoire', titre: 'Grimoire', nombre: 6, parmi: sortsDeListe(c.incantation.liste ?? c.id, 1) })
    if (col['sorts-prepares']) blocs.push({ type: 'prepares', titre: 'Sorts préparés', nombre: col['sorts-prepares'], parmi: c.incantation.grimoire ? (b.grimoire ?? []) : sortsDeListe(c.incantation.liste ?? c.id, 1) })
  }
  // Espèce : compétences, don d'origine (la taille et le lignage se choisissent à l'étape Origine).
  for (const t of e.traits) {
    for (const x of t.effets ?? []) {
      if (x.type === 'maitrise' && x.domaine === 'competence' && x.choix)
        blocs.push({ type: 'competences', source: t.id, titre: t.nom, nombre: x.choix, parmi: x.parmi ?? COMPETENCES_TOUTES })
      if (x.type === 'special' && x.code === 'don-origine')
        blocs.push({ type: 'don', source: 'espece', titre: `${t.nom} : un don d’origine`, parmi: Object.values(dons).filter((d) => d.categorie === 'origine' && d.id !== h.don.id).map((d) => d.id) })
    }
  }
  // Dons d'origine qui demandent des choix : Initié à la magie (sorts), Doué (3 compétences ou outils).
  const donsOrigine: { source: string; id: string; liste?: string }[] = [{ source: h.id, id: h.don.id, liste: h.don.liste }]
  if (b.donEspece) donsOrigine.push({ source: 'espece', id: b.donEspece })
  for (const d of donsOrigine) {
    if (d.id === 'initie-a-la-magie') blocs.push({ type: 'initie', source: d.source, titre: `Initié à la magie (${d.source === 'espece' ? e.nom : h.nom})`, liste: d.liste ?? null })
    if (d.id === 'doue') blocs.push({ type: 'competences', source: `doue-${d.source}`, titre: 'Doué : 3 compétences ou outils', nombre: 3, parmi: [...COMPETENCES_TOUTES, ...outilsConnus], outils: true })
  }
  if (c.outilAuChoix) blocs.push({ type: 'outil', source: c.id, titre: `Outil ou instrument (${c.nom})`, parmi: [...OUTILS_ARTISAN, 'instrument-de-musique'] })
  if ('choix' in h.outil) blocs.push({ type: 'outil', source: h.id, titre: `Outil (${h.nom})`, parmi: h.outil.choix === 'artisan' ? [...OUTILS_ARTISAN] : [h.outil.choix] })
  // Expertise (roublard) : parmi les compétences maîtrisées, une fois les autres blocs remplis.
  const expertise = c.aptitudes.filter((a) => a.niveau === 1).flatMap((a) => a.effets ?? []).find((x) => x.type === 'special' && x.code === 'expertise')
  if (expertise?.type === 'special') blocs.push({ type: 'expertise', titre: 'Expertise', nombre: expertise.nombre ?? 2 })
  blocs.push({ type: 'langues', titre: 'Langues', nombre: 2, parmi: langues.filter((l) => l.rarete === 'courante' && l.id !== 'commun').map((l) => l.id) })
  if (codeDeClasse(c, 'argot-des-voleurs'))
    blocs.push({ type: 'langue-classe', titre: `Une langue de plus (${c.nom})`, parmi: languesDeRoublard() })
  blocs.push({ type: 'equipement', source: 'classe', titre: `Équipement ${/^[aeéiouy]/i.test(c.nom) ? 'd’' : 'de '}${c.nom.toLowerCase()}`, options: (['A', 'B'] as const).flatMap((k) => (c.equipement[k] ? [{ id: k, lignes: c.equipement[k]! }] : [])) })
  blocs.push({ type: 'equipement', source: 'historique', titre: `Équipement (${h.nom})`, options: (['A', 'B'] as const).flatMap((k) => (h.equipement[k] ? [{ id: k, lignes: h.equipement[k]! }] : [])) })
  return blocs
}

// Armes d'une catégorie maîtrisée, pour les bottes d'arme.
export function armesMaitrisees(cats: string[]): string[] {
  return ARMES.filter((a) => armeDansCategories(a, cats)).map((a) => a.id)
}

// Compétences déjà acquises par l'historique (et par les autres choix), pour les griser (RM22).
export function competencesAcquises(b: Brouillon, sauf?: string): Map<string, string> {
  const m = new Map<string, string>()
  const h = b.historique ? historiques[b.historique] : undefined
  for (const x of h?.competences ?? []) m.set(x, h!.nom)
  for (const [source, liste] of Object.entries(b.competences)) if (source !== sauf) for (const x of liste) if (!m.has(x)) m.set(x, nomSource(b, source))
  return m
}
function nomSource(b: Brouillon, source: string): string {
  if (b.classe === source) return classes[source]?.nom ?? source
  const t = b.espece ? especes[b.espece]?.traits.find((x) => x.id === source) : undefined
  if (t) return especes[b.espece!]!.nom
  if (source.startsWith('doue')) return 'Doué'
  return source
}

// Expertises encore valables : une compétence décochée ailleurs perd son expertise.
export const expertisesValides = (b: Brouillon) => { const m = competencesAcquises(b); return (b.expertises ?? []).filter((x) => m.has(x)) }

// Ce qui manque encore à un bloc (0 = complet).
export function manque(b: Brouillon, bloc: BlocDeChoix): number {
  switch (bloc.type) {
    case 'option': return b.options[bloc.id] ? 0 : 1
    case 'competences': return Math.max(0, bloc.nombre - (b.competences[bloc.source]?.length ?? 0) - (bloc.outils ? b.outils[bloc.source]?.length ?? 0 : 0))
    case 'outil': return b.outils[bloc.source]?.length ? 0 : 1
    case 'expertise': return Math.max(0, bloc.nombre - expertisesValides(b).length)
    case 'don': return (bloc.source === 'espece' ? b.donEspece : b.donStyle) ? 0 : 1
    case 'bottes': return Math.max(0, bloc.nombre - b.bottes.length)
    case 'mineurs': return Math.max(0, bloc.nombre - b.mineurs.length)
    case 'prepares': return Math.max(0, bloc.nombre - b.prepares.filter((x) => bloc.parmi.includes(x)).length)
    case 'grimoire': return Math.max(0, bloc.nombre - (b.grimoire?.length ?? 0))
    case 'multiples': { const l = b.multiples?.[bloc.id] ?? []; return Math.max(0, bloc.nombre - l.filter((x) => !bloc.options.find((o) => o.id === x)?.grise).length) }
    case 'initie': { const i = b.initie[bloc.source]; return !i?.liste ? 3 : Math.max(0, 2 - i.mineurs.length) + (i.sort ? 0 : 1) }
    case 'langue-classe': return b.langueClasse && !b.langues.includes(b.langueClasse) ? 0 : 1
    case 'langues': return Math.max(0, bloc.nombre - b.langues.length)
    case 'equipement': return (bloc.source === 'classe' ? b.equipementClasse : b.equipementHistorique) ? 0 : 1
  }
}

// Ce qui empêche de passer à l'étape suivante (null = rien).
export function bloquant(b: Brouillon, etape: number, outilsConnus: string[] = []): string | null {
  const e = b.espece ? especes[b.espece] : undefined
  if (etape === 0 && !b.classe) return 'Choisis une classe.'
  if (etape === 1) {
    if (!b.historique) return 'Choisis un historique.'
    if (!bonusValide(b)) return 'Répartis +2 et +1, ou +1 trois fois, sur les caractéristiques de l’historique.'
    if (!b.espece) return 'Choisis une espèce.'
    if (e && e.tailles.length > 1 && !b.taille) return 'Choisis la taille.'
    const lignage = e?.traits.find((t) => t.options?.length && !b.options[t.id])
    if (lignage) return `Choisis : ${lignage.nom.toLowerCase()}.`
  }
  if (etape === 2 && !baseValide(b)) return b.methode === 'points' ? `Dépense au plus ${BUDGET_POINTS} points, chaque valeur entre 8 et 15.` : 'Place une valeur sur chaque caractéristique.'
  if (etape === 3) {
    const n = blocsDeChoix(b, outilsConnus).reduce((s, x) => s + manque(b, x), 0)
    if (n) return `Encore ${n} choix à faire.`
  }
  if (etape === 4 && !b.nom.trim()) return 'Donne un nom à ton personnage.'
  return null
}

// ---------- Équipement de départ → objets du sac et bourse ----------
const kg = (s: string | null | undefined) => (s ? Number(s.replace(' kg', '').replace(',', '.')) || 0 : 0)
type Sortie = { objets: Personnage['objets']; bourse: Personnage['bourse'] }
export function equiper(lignes: LigneEquipement[], catalogue: Objet[], depart: Sortie = { objets: [], bourse: { pp: 0, po: 0, pe: 0, pa: 0, pc: 0 } }): Sortie {
  const objets = [...depart.objets]
  const bourse = { ...depart.bourse }
  const ajouter = (o: Omit<Personnage['objets'][number], 'id'>) => {
    const meme = objets.find((x) => x.nom === o.nom && x.ref === o.ref && x.place === o.place)
    if (meme) meme.quantite += o.quantite
    else objets.push({ id: `o${objets.length + 1}`, ...o })
  }
  const parId = new Map(catalogue.map((o) => [o.id, o]))
  const poser = (l: LigneEquipement, multiple = 1) => {
    if ('pieces' in l) { bourse[l.piece] += l.pieces * multiple; return }
    if ('nom' in l) { ajouter({ ref: null, nom: l.nom, quantite: l.quantite * multiple, place: 'sac', poidsKg: 0 }); return }
    const a = arme(l.ref), r = armure(l.ref)
    if (a) return ajouter({ ref: a.id, nom: a.nom, quantite: l.quantite * multiple, place: 'equipe', poidsKg: kg(a.poids) })
    if (r) return ajouter({ ref: r.id, nom: r.nom, quantite: l.quantite * multiple, place: 'equipe', poidsKg: kg(r.poids) })
    const o = parId.get(l.ref)
    if (!o) return ajouter({ ref: null, nom: l.ref, quantite: l.quantite * multiple, place: 'sac', poidsKg: 0 })
    if (o.type === 'materiel' && o.contenu) { for (const x of o.contenu) poser(x, l.quantite * multiple); return }
    if (o.type === 'monture') return
    const v = o.variantes?.find((x) => x.id === l.variante) ?? (o.variantes && !o.poidsKg ? o.variantes[0] : undefined)
    // Munitions : la variante est vendue par lot (20 flèches) ; on compte à l'unité.
    const parLot = v?.quantite ?? 1
    const nom = v ? (o.id === 'munitions' ? v.nom : `${o.nom} (${v.nom.replace(/ \(.*\)$/, '').toLowerCase()})`) : `${o.nom}${l.precision && !/ci-dessus/.test(l.precision) ? ` ${l.precision}` : ''}`
    const poids = (v?.poidsKg ?? o.poidsKg ?? 0) / parLot
    ajouter({ ref: null, nom, quantite: l.quantite * multiple, place: o.id === 'symbole-sacre' ? 'equipe' : 'sac', poidsKg: Math.round(poids * 1000) / 1000 })
  }
  for (const l of lignes) poser(l)
  return { objets, bourse }
}

// ---------- Le personnage ----------
export function creerPersonnage(b: Brouillon, catalogue: Objet[], id: string, maintenant: string): Personnage {
  const c = classes[b.classe!]!, h = historiques[b.historique!]!, e = especes[b.espece!]!
  const choix: Personnage['choix'] = []
  for (const [source, ref] of Object.entries(b.options)) choix.push({ niveau: 1, type: 'option', source, ref })
  for (const [source, refs] of Object.entries(b.multiples ?? {})) for (const ref of refs) if (c.aptitudes.some((a) => a.id === source && a.niveau === 1)) choix.push({ niveau: 1, type: 'option', source, ref })
  for (const [source, refs] of Object.entries(b.competences)) if (refs.length) choix.push({ niveau: 1, type: 'competences', source, refs })
  for (const [source, refs] of Object.entries(b.outils)) if (refs.length) choix.push({ niveau: 1, type: 'outils', source, refs })
  if (expertisesValides(b).length) choix.push({ niveau: 1, type: 'expertise', source: 'expertise', refs: expertisesValides(b) })
  choix.push({ niveau: 1, type: 'don', source: h.id, ref: h.don.id })
  if (b.donEspece) choix.push({ niveau: 1, type: 'don', source: e.id, ref: b.donEspece })
  if (b.donStyle) choix.push({ niveau: 1, type: 'don', source: 'style-de-combat', ref: b.donStyle })
  const sorts: Personnage['sorts'] = [
    ...b.mineurs.map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: true })),
    ...Object.values(b.initie).flatMap((i) => [...i.mineurs, ...(i.sort ? [i.sort] : [])].map((ref) => ({ ref, prepare: true, source: 'don' as const, toujours: true }))),
    ...b.prepares.filter((ref) => !c.incantation?.grimoire || (b.grimoire ?? []).includes(ref)).map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: false })),
  ]
  // « @outil-de-classe » : l'outil ou l'instrument choisi pour la maîtrise de la classe (moine).
  const lignes = [...(c.equipement[b.equipementClasse ?? 'A'] ?? []), ...(h.equipement[b.equipementHistorique ?? 'A'] ?? [])]
    .flatMap((l) => ('ref' in l && l.ref === OUTIL_DE_CLASSE ? (b.outils[c.id]?.[0] ? [{ ...l, ref: b.outils[c.id][0] }] : []) : [l]))
  const { objets, bourse } = equiper(lignes, catalogue)
  const p: Personnage = {
    id, versionSchema: 1, nom: b.nom.trim(), campagne: null, xp: seuilXp(b.niveauDepart ?? 1), progression: 'xp',
    caracteristiques: Object.fromEntries(CARACS.map((x) => [x, b.base[x] ?? 8])) as Personnage['caracteristiques'],
    origine: {
      historique: h.id, espece: e.id, taille: b.taille ?? (e.tailles.includes('P') && !e.tailles.includes('M') ? 'P' : 'M'),
      bonus: Object.fromEntries(Object.entries(b.bonus).filter(([, x]) => x)), langues: ['commun', ...b.langues, ...(b.langueClasse && codeDeClasse(c, 'argot-des-voleurs') ? [b.langueClasse] : [])],
    },
    niveaux: [{ classe: c.id, niveau: 1, sousClasse: null, pvGagnes: [c.deDeVie] }],
    choix, expertises: expertisesValides(b), bottes: b.bottes,
    pv: { actuels: 0, temporaires: 0 }, desDeVieDepenses: 0, inspiration: false, epuisement: 0,
    jetsContreLaMort: { reussites: 0, echecs: 0 },
    sorts, emplacementsDepenses: {}, sortGratuitUtilise: false,
    ...(c.incantation?.grimoire ? { grimoire: [...(b.grimoire ?? [])] } : {}),
    // Analyse du lot 3, point 5 : les sorts préparés restent modifiables jusqu'au premier repos long.
    preparationOuverte: true,
    bourse, objets, ressources: {}, etats: [], concentration: null,
    // RM24 : les épingles par défaut sont posées à la première ouverture (armes équipées, sorts à jet).
    favoris: { epingles: [], retires: [], initialises: false },
    identite: { alignement: b.alignement, apparence: b.apparence, histoire: '' },
    modifieLe: maintenant,
  }
  // Retour JeanPhi du 2026-12-21 : un perso qui récupère l'inspiration à chaque repos long (humain, Ingénieux) la commence en main.
  return { ...p, pv: { actuels: pvMax(p), temporaires: 0 }, inspiration: codeActif(p, 'inspiration-repos-long') }
}

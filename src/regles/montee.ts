// Lot 4 : la montée de niveau (RM5, RM15, RM18, RM34, RM35). Une fonction pure calcule ce que le niveau
// demande (besoinsMontee), ce qui manque encore (manqueMontee) et le personnage d'après (monterNiveau).
// L'assistant n'affiche que les étapes du niveau atteint. Le multiclassage viendra au lot 9 :
// on monte toujours la première classe.
import { classes, competences as COMPETENCES, dons, sort as sortRef, sousClasses } from '../referentiel'
import type { Carac, Don } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { CARACS, maitrisesCompetences, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { armesMaitrisees, sortsDeListe } from './creation'
import { moyenneDe, pvMax } from './defense'
import { effetsActifs } from './effets'
import { estLanceur, modePreparation } from './sorts'
// Le léger (seuils d'XP, copies) est dans progression.ts, chargé au démarrage ; ce fichier ne l'est qu'avec l'assistant.
export * from './progression'

export type Liste = { nombre: number; parmi: string[] }
export type Besoins = {
  classe: string
  niveauClasse: number // niveau de classe atteint
  niveau: number // niveau total atteint
  de: number // dé de vie
  moyenne: number
  aptitudes: { id: string; nom: string; cle: string }[] // ce que le niveau apporte, pour l'annonce (cle : texte du SRD)
  sousClasse: string[] | null
  amelioration: { epique: boolean; parmi: string[] } | null
  options: { id: string; nom: string; options: { id: string; nom: string }[] }[]
  donStyle: string[] | null
  bottes: Liste | null
  // Lot 7 : compétences au choix (Savoir primal) et Expertise (roublard niveau 6).
  competences: (Liste & { source: string; nom: string })[]
  expertise: Liste | null
  mineurs: Liste | null
  prepares: Liste | null
  niveauSortMax: number
}

export type ChoixMontee = {
  pv: { mode: 'moyenne' | 'jet' | 'vrai-de'; valeur: number } | null
  sousClasse?: string
  // Amélioration : don choisi + caractéristiques augmentées (une entrée par +1).
  amelioration?: { don: string; caracs: Carac[] }
  options: Record<string, string>
  donStyle?: string
  bottes: string[]
  competences?: Record<string, string[]>
  expertises?: string[]
  mineurs: string[]
  prepares: string[]
}
export const choixVide = (): ChoixMontee => ({ pv: null, options: {}, bottes: [], mineurs: [], prepares: [] })

const aCode = (effets: { type: string; code?: string }[] | undefined, code: string) => (effets ?? []).some((e) => e.type === 'special' && e.code === code)

// RM34 : prérequis d'un don (niveau, caractéristique minimale, aptitude Sorts ou Style de combat).
export function prerequisRemplis(p: Personnage, d: Don, niveau = niveauTotal(p)): boolean {
  const v = valeurs(p)
  return d.prerequis.every((r) => {
    const n = /^niveau (\d+)/.exec(r)
    if (n) return niveau >= Number(n[1])
    const c = /^(.+) (\d+) ou plus$/.exec(r)
    if (c) return c[1].split(' ou ').some((nom) => CARACS.some((k) => nomCarac(k) === nom.trim() && v[k] >= Number(c[2])))
    if (r === 'aptitude Sorts') return estLanceur(p)
    if (r === 'aptitude Style de combat') return true
    return true
  })
}
const NOMS: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
const nomCarac = (c: Carac) => NOMS[c]

const donsPris = (p: Personnage) => new Set(p.choix.filter((c) => c.type === 'don').map((c) => c.ref))
const sortsConnus = (p: Personnage) => new Set(p.sorts.map((s) => s.ref))

// Sorts de domaine (ou de sous-classe) qui deviennent toujours préparés à ce niveau de classe.
export function sortsDeSousClasse(sousClasse: string | null | undefined, avant: number, apres: number): string[] {
  const sc = sousClasse ? sousClasses[sousClasse] : undefined
  return Object.entries(sc?.sortsToujoursPrepares ?? {}).filter(([n]) => Number(n) > avant && Number(n) <= apres).flatMap(([, ids]) => ids)
}

export function besoinsMontee(p: Personnage, choix: Partial<ChoixMontee> = {}): Besoins {
  const n0 = p.niveaux[0]
  const c = classes[n0.classe]
  const nc = n0.niveau + 1
  const niveau = niveauTotal(p) + 1
  const prog = c.progression[nc - 1], avant = c.progression[nc - 2]
  const sc = n0.sousClasse ?? (nc === c.sousClasseNiveau ? choix.sousClasse : undefined)
  // Les aptitudes gagnées à ce niveau suivent la table de classe (l'amélioration revient aux niveaux 4, 8, 12…).
  const aptsClasse = prog.aptitudes.flatMap((x) => c.aptitudes.filter((a) => a.id === x.id))
  const aptsSc = sc ? (sousClasses[sc]?.aptitudes ?? []).filter((a) => a.niveau === nc) : []
  const aptitudes = [...aptsClasse, ...aptsSc]
  const pris = donsPris(p)
  const libre = (d: Don) => d.repetable || !pris.has(d.id)
  // Amélioration de caractéristique en tête, puis les dons par ordre alphabétique (SRD, pack et Mes contenus mêlés).
  const alpha = (x: { id: string; nom: string }, y: { id: string; nom: string }) =>
    x.id === 'amelioration-de-caracteristique' ? -1 : y.id === 'amelioration-de-caracteristique' ? 1 : x.nom.localeCompare(y.nom, 'fr')
  const general = Object.values(dons).filter((d) => d.categorie === 'general' && libre(d) && prerequisRemplis(p, d, niveau)).sort(alpha).map((d) => d.id)
  const epique = aptitudes.some((a) => aCode(a.effets, 'don-epique'))
  const asi = aptitudes.some((a) => aCode(a.effets, 'don-general'))
  const amelioration = epique
    ? { epique: true, parmi: [...Object.values(dons).filter((d) => d.categorie === 'epique' && libre(d) && prerequisRemplis(p, d, niveau)).sort(alpha).map((d) => d.id), ...general] }
    : asi ? { epique: false, parmi: general } : null
  const options = aptitudes.filter((a) => a.options?.length).map((a) => ({ id: a.id, nom: a.nom, options: a.options!.map((o) => ({ id: o.id, nom: o.nom })) }))
  const donStyle = aptitudes.some((a) => aCode(a.effets, 'don-style'))
    ? Object.values(dons).filter((d) => d.categorie === 'style' && !pris.has(d.id)).map((d) => d.id) : null
  const plusBottes = (prog.colonnes['bottes-d-arme'] ?? 0) - (avant.colonnes['bottes-d-arme'] ?? 0)
  const bottes = plusBottes > 0 ? { nombre: plusBottes, parmi: armesMaitrisees(c.maitrises.armes).filter((x) => !p.bottes.includes(x)) } : null
  const maitrisees = new Set(maitrisesCompetences(p).map((x) => x.competence))
  const competences = aptitudes.flatMap((a) => (a.effets ?? []).flatMap((e) => (e.type === 'maitrise' && e.domaine === 'competence' && e.choix
    ? [{ source: a.id, nom: a.nom, nombre: e.choix, parmi: (e.parmi ?? COMPETENCES.map((x) => x.id)).filter((x) => !maitrisees.has(x)) }] : [])))
  const nbExpertise = aptitudes.flatMap((a) => a.effets ?? []).reduce((s, e) => s + (e.type === 'special' && e.code === 'expertise' ? e.nombre ?? 2 : 0), 0)
  const expertise = nbExpertise ? { nombre: nbExpertise, parmi: [...maitrisees].filter((x) => !p.expertises.includes(x)) } : null
  let mineurs: Liste | null = null, prepares: Liste | null = null
  const niveauSortMax = prog.emplacements.length
  if (c.incantation) {
    const liste = c.incantation.liste ?? c.id
    const connus = sortsConnus(p)
    const plusMineurs = (prog.colonnes['sorts-mineurs'] ?? 0) - (avant.colonnes['sorts-mineurs'] ?? 0)
    if (plusMineurs > 0) mineurs = { nombre: plusMineurs, parmi: sortsDeListe(liste, 0).filter((x) => !connus.has(x)) }
    // Les sorts de domaine qui arrivent ne comptent pas dans la limite ; s'ils étaient préparés, la place se libère.
    const domaine = new Set(sortsDeSousClasse(sc, n0.sousClasse ? n0.niveau : 0, nc))
    const dejaPrepares = p.sorts.filter((s) => s.prepare && !s.toujours && !domaine.has(s.ref) && (sortRef(s.ref)?.niveau ?? 0) > 0).length
    const plus = (prog.colonnes['sorts-prepares'] ?? 0) - dejaPrepares
    const parmi = Array.from({ length: niveauSortMax }, (_, i) => sortsDeListe(liste, i + 1)).flat().filter((x) => !connus.has(x) && !domaine.has(x))
    if (plus > 0) prepares = { nombre: Math.min(plus, parmi.length), parmi }
  }
  return {
    classe: c.id, niveauClasse: nc, niveau, de: c.deDeVie, moyenne: moyenneDe(c.deDeVie),
    aptitudes: [...aptsClasse.map((a) => ({ id: a.id, nom: a.nom, cle: `${c.id}:${a.id}` })), ...aptsSc.map((a) => ({ id: a.id, nom: a.nom, cle: `${sc}:${a.id}` }))]
      .filter((a) => !/^sous-classe-de-/.test(a.id)),
    sousClasse: !n0.sousClasse && nc === c.sousClasseNiveau ? c.sousClasses : null,
    amelioration, options, donStyle, bottes, competences, expertise, mineurs, prepares, niveauSortMax,
  }
}

// Les étapes de l'assistant pour ce niveau (maquettes 11a-11h) : PV toujours, le reste seulement s'il y a à choisir.
export type Etape = 'pv' | 'sous-classe' | 'amelioration' | 'choix' | 'sorts' | 'recap'
export function etapesMontee(b: Besoins): Etape[] {
  return [
    'pv',
    ...(b.sousClasse ? ['sous-classe' as const] : []),
    ...(b.amelioration ? ['amelioration' as const] : []),
    ...(b.options.length || b.donStyle || b.bottes || b.competences.length || b.expertise ? ['choix' as const] : []),
    ...(b.mineurs || b.prepares ? ['sorts' as const] : []),
    'recap',
  ]
}

// Caractéristiques qu'un don d'amélioration laisse augmenter, et de combien en tout.
export function augmentationDuDon(donId: string): { parmi: Carac[]; points: number; max: number; repartir: boolean } | null {
  const e = dons[donId]?.effets.find((x) => x.type === 'caracteristique')
  if (!e || e.type !== 'caracteristique') return null
  return { parmi: e.choix, points: e.valeur, max: e.max, repartir: !!e.repartir }
}

// Ce qui empêche de passer l'étape (null = rien).
export function manqueMontee(p: Personnage, b: Besoins, etape: Etape, ch: ChoixMontee): string | null {
  if (etape === 'pv' && !ch.pv) return 'Choisis comment gagner tes points de vie.'
  if (etape === 'pv' && ch.pv && (ch.pv.valeur < 1 || ch.pv.valeur > b.de)) return `Le dé doit faire entre 1 et ${b.de}.`
  if (etape === 'sous-classe' && !ch.sousClasse) return 'Choisis une sous-classe.'
  if (etape === 'amelioration') {
    const a = ch.amelioration
    if (!a) return 'Choisis une amélioration de caractéristiques ou un don.'
    const aug = augmentationDuDon(a.don)
    if (aug) {
      if (a.caracs.length !== aug.points) return aug.points === 2 ? 'Ajoute +2 à une caractéristique, ou +1 à deux caractéristiques.' : 'Choisis la caractéristique à augmenter.'
      const v = valeurs(p)
      for (const c of new Set(a.caracs)) if (v[c] + a.caracs.filter((x) => x === c).length > aug.max) return `${NOMS[c]} ne peut pas dépasser ${aug.max}.`
    }
  }
  if (etape === 'choix') {
    for (const o of b.options) if (!ch.options[o.id]) return `Choisis une option pour ${o.nom}.`
    if (b.donStyle && !ch.donStyle) return 'Choisis un style de combat.'
    if (b.bottes && ch.bottes.length < b.bottes.nombre) return `Choisis encore ${b.bottes.nombre - ch.bottes.length} botte(s) d’arme.`
    for (const c of b.competences) if ((ch.competences?.[c.source]?.length ?? 0) < c.nombre) return `Choisis une compétence pour ${c.nom}.`
    if (b.expertise && (ch.expertises?.length ?? 0) < b.expertise.nombre) return `Choisis encore ${b.expertise.nombre - (ch.expertises?.length ?? 0)} compétence(s) pour l’Expertise.`
  }
  if (etape === 'sorts') {
    if (b.mineurs && ch.mineurs.length < b.mineurs.nombre) return `Choisis encore ${b.mineurs.nombre - ch.mineurs.length} sort(s) mineur(s).`
    if (b.prepares && ch.prepares.length < b.prepares.nombre) return `Choisis encore ${b.prepares.nombre - ch.prepares.length} sort(s) à préparer.`
  }
  return null
}

// Le personnage d'après. La copie d'avant est gardée par l'appelant (copiesNiveau, 30 jours).
export function monterNiveau(p: Personnage, ch: ChoixMontee, maintenant = new Date().toISOString()): Personnage {
  const b = besoinsMontee(p, ch)
  const n0 = p.niveaux[0]
  const nc = b.niveauClasse
  const sousClasse = n0.sousClasse ?? (b.sousClasse ? ch.sousClasse ?? null : null)
  const choix = [...p.choix]
  const ajout = (x: Personnage['choix'][number]) => choix.push({ ...x, niveau: b.niveau })
  if (b.amelioration && ch.amelioration) {
    const source = b.amelioration.epique ? 'faveur-epique' : 'amelioration-de-caracteristique'
    ajout({ niveau: 0, type: 'don', source, ref: ch.amelioration.don })
    if (ch.amelioration.caracs.length) ajout({ niveau: 0, type: 'caracteristique', source, ref: ch.amelioration.don, refs: ch.amelioration.caracs })
  }
  for (const o of b.options) if (ch.options[o.id]) ajout({ niveau: 0, type: 'option', source: o.id, ref: ch.options[o.id] })
  if (b.donStyle && ch.donStyle) ajout({ niveau: 0, type: 'don', source: 'style-de-combat', ref: ch.donStyle })
  for (const c of b.competences) if (ch.competences?.[c.source]?.length) ajout({ niveau: 0, type: 'competences', source: c.source, refs: ch.competences[c.source] })
  const expertises = b.expertise ? (ch.expertises ?? []).slice(0, b.expertise.nombre) : []
  if (expertises.length) ajout({ niveau: 0, type: 'expertise', source: 'expertise', refs: expertises })
  // Sorts : on ajoute sans rien retirer (analyse du lot 4). Les sorts de domaine deviennent « toujours préparés ».
  const domaine = sortsDeSousClasse(sousClasse, n0.sousClasse ? n0.niveau : 0, nc)
  const sorts = [
    ...p.sorts.filter((s) => !domaine.includes(s.ref)),
    ...domaine.map((ref) => ({ ref, prepare: true, source: 'domaine' as const, toujours: true })),
    ...(b.mineurs ? ch.mineurs : []).map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: true })),
    ...(b.prepares ? ch.prepares : []).map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: false })),
  ]
  const de = ch.pv?.valeur ?? b.moyenne
  const q: Personnage = {
    ...p,
    niveaux: [{ ...n0, niveau: nc, sousClasse, pvGagnes: [...n0.pvGagnes, de] }, ...p.niveaux.slice(1)],
    choix,
    bottes: b.bottes ? [...p.bottes, ...ch.bottes] : p.bottes,
    expertises: [...p.expertises, ...expertises],
    sorts,
    modifieLe: maintenant,
    // RM53 : barde, ensorceleur, occultiste remplacent un sort préparé à chaque niveau gagné.
    ...(modePreparation(classes[n0.classe]) === 'un-niveau' ? { preparationOuverte: true, retraitsPrepares: 0 } : {}),
  }
  // RM18 : les PV actuels gagnent ce que le maximum gagne (dé + CON, et la CON augmentée compte pour chaque niveau).
  const gain = pvMax(q) - pvMax(p)
  return { ...q, pv: { ...q.pv, actuels: Math.max(0, Math.min(pvMax(q), p.pv.actuels + gain)) } }
}

// PV gagnés à ce niveau : le dé (ou la moyenne) + modificateur de CON, au moins 1.
export const pvDuNiveau = (p: Personnage, de: number) => Math.max(1, de + modificateur(valeurs(p).con))

// Les effets actifs qui arrivent avec le niveau (pour « Ce que ça change »).
export function nouveautes(avant: Personnage, apres: Personnage): string[] {
  const cle = (x: ReturnType<typeof effetsActifs>[number]) => `${x.source.type}:${x.source.id}:${x.source.nom}`
  const vus = new Set(effetsActifs(avant).map(cle))
  return [...new Set(effetsActifs(apres).filter((x) => !vus.has(cle(x))).map((x) => x.source.nom))]
}


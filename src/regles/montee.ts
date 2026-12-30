// Lot 4 : la montée de niveau (RM5, RM15, RM18, RM34, RM35). Une fonction pure calcule ce que le niveau
// demande (besoinsMontee), ce qui manque encore (manqueMontee) et le personnage d'après (monterNiveau).
// L'assistant n'affiche que les étapes du niveau atteint. Lot 9 (multiclassage) : on monte la classe choisie
// (ChoixMontee.classe, par défaut la première), ou on en prend une nouvelle.
import { classes, competences as COMPETENCES, dons, sort as sortRef, sousClasses } from '../referentiel'
import type { Aptitude, Carac, Don, Effet } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { CARACS, maitrisesCompetences, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { armesMaitrisees, sortsDeListe } from './creation'
import { maitrisesEquipement, moyenneDe, pvMax } from './defense'
import { effetsActifs } from './effets'
import { classeDeLEntree, classesLanceuses, estLanceur, niveauSortMax as sortMaxClasse, niveauxArcanum, rouvrirPreparation } from './sorts'
import { choixDeClasse } from './multiclassage'
import { optionsMultiples, type BesoinOptions } from './options'
// Le léger (seuils d'XP, copies) est dans progression.ts, chargé au démarrage ; ce fichier ne l'est qu'avec l'assistant.
export * from './progression'

// Les aptitudes « … érudit » des magiciens : sorts gratuits d'une école au grimoire.
export const ERUDITS: Record<string, string> = { 'evocateur-erudit': 'Évocation', 'erudit-abjuration': 'Abjuration', 'erudit-divination': 'Divination', 'erudit-illusion': 'Illusion' }
export const deLEcole = (e: string) => (/^[AÉEIOU]/.test(e) ? `d’${e}` : `de ${e}`)

export type Liste = { nombre: number; parmi: string[] }
export type Besoins = {
  classe: string
  // Lot 9 : nouvelle classe (multiclassage) ; l'étape « Classe » s'affiche s'il y a un choix.
  nouvelle: boolean
  choixClasse: boolean
  niveauClasse: number // niveau de classe atteint
  niveau: number // niveau total atteint
  de: number // dé de vie
  moyenne: number
  aptitudes: { id: string; nom: string; cle: string }[] // ce que le niveau apporte, pour l'annonce (cle : texte du SRD)
  sousClasse: string[] | null
  amelioration: { epique: boolean; parmi: string[] } | null
  // cle : où lire la règle (classe ou sous-classe) ; sorts : ceux que l'option donne, par niveau de classe (terrains du druide).
  options: { id: string; nom: string; cle: string; options: { id: string; nom: string; sorts: { niveau: number; ids: string[] }[] }[] }[]
  donStyle: string[] | null
  bottes: Liste | null
  // Lot 7 : compétences au choix (Savoir primal) et Expertise (roublard niveau 6).
  competences: (Liste & { source: string; nom: string; cle?: string })[]
  expertise: Liste | null
  mineurs: Liste | null
  prepares: Liste | null
  niveauSortMax: number
  // Lot 8b : métamagies, manifestations (plusieurs options, avec prérequis) ; arcanum (occultiste) ; grimoire (magicien).
  multiples: BesoinOptions[]
  arcanum: { niveau: number; parmi: string[] } | null
  grimoire: (Liste & { evocation: number; ecole: string }) | null
}

export type ChoixMontee = {
  // Lot 9 : la classe qui monte (absente = la première).
  classe?: string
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
  // Lot 8b : la liste complète des options choisies pour chaque aptitude à choix multiples.
  multiples?: Record<string, string[]>
  arcanum?: string
  grimoire?: string[]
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

// Sorts donnés par une option d'aptitude, rangés par niveau de classe où ils arrivent.
function sortsDeLOption(effets: Effet[] | undefined, niveau: number): { niveau: number; ids: string[] }[] {
  const parNiveau = new Map<number, string[]>()
  for (const e of effets ?? []) if (e.type === 'sort') parNiveau.set(e.niveau ?? niveau, [...(parNiveau.get(e.niveau ?? niveau) ?? []), e.sort])
  return [...parNiveau].sort(([x], [y]) => x - y).map(([n, ids]) => ({ niveau: n, ids }))
}

// La classe qui monte : une classe du personnage, ou une nouvelle (niveau 0, multiclassage).
function classeQuiMonte(p: Personnage, classe?: string): Personnage['niveaux'][number] {
  const id = classe ?? p.niveaux[0].classe
  return p.niveaux.find((n) => n.classe === id) ?? { classe: id, niveau: 0, sousClasse: null, pvGagnes: [] }
}

export function besoinsMontee(p: Personnage, choix: Partial<ChoixMontee> = {}): Besoins {
  const n0 = classeQuiMonte(p, choix.classe)
  const nouvelle = n0.niveau === 0
  const c = classes[n0.classe]
  const nc = n0.niveau + 1
  const niveau = niveauTotal(p) + 1
  const prog = c.progression[nc - 1], avant = c.progression[nc - 2] ?? { colonnes: {} as Record<string, number>, emplacements: [] as number[], aptitudes: [] }
  const sc = n0.sousClasse ?? (nc === c.sousClasseNiveau ? choix.sousClasse : undefined)
  // Les aptitudes gagnées à ce niveau suivent la table de classe (l'amélioration revient aux niveaux 4, 8, 12…).
  const aptsClasse = prog.aptitudes.flatMap((x) => c.aptitudes.filter((a) => a.id === x.id))
  const aptsSc = sc ? (sousClasses[sc]?.aptitudes ?? []).filter((a) => a.niveau === nc) : []
  const aptitudes = [...aptsClasse, ...aptsSc]
  const cleTexte = (a: Aptitude) => `${aptsSc.includes(a) ? sc : c.id}:${a.id}`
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
  const options = aptitudes.filter((a) => a.options?.length).map((a) => ({ id: a.id, nom: a.nom, cle: cleTexte(a), options: a.options!.map((o) => ({ id: o.id, nom: o.nom, sorts: sortsDeLOption(o.effets, a.niveau) })) }))
  const donStyle = aptitudes.some((a) => aCode(a.effets, 'don-style'))
    ? Object.values(dons).filter((d) => d.categorie === 'style' && !pris.has(d.id)).map((d) => d.id) : null
  const plusBottes = (prog.colonnes['bottes-d-arme'] ?? 0) - (avant.colonnes['bottes-d-arme'] ?? 0)
  // Lot 9 : une nouvelle classe ne donne que ses maîtrises de multiclassage ; les bottes portent sur toutes les armes maîtrisées.
  const armesOk = nouvelle ? [...maitrisesEquipement(p, 'armes'), ...(c.multiclassage?.armes ?? [])] : c.maitrises.armes
  const bottes = plusBottes > 0 ? { nombre: plusBottes, parmi: armesMaitrisees(armesOk).filter((x) => !p.bottes.includes(x)) } : null
  const maitrisees = new Set(maitrisesCompetences(p).map((x) => x.competence))
  const competences = [
    ...(nouvelle && c.multiclassage?.competences
      ? [{ source: 'multiclassage', nom: `${c.nom} (multiclassage)`, nombre: c.multiclassage.competences, parmi: c.competences.parmi.filter((x) => !maitrisees.has(x)) }] : []),
    ...aptitudes.flatMap((a) => (a.effets ?? []).flatMap((e) => (e.type === 'maitrise' && e.domaine === 'competence' && e.choix
      ? [{ source: a.id, nom: a.nom, cle: cleTexte(a), nombre: e.choix, parmi: (e.parmi ?? COMPETENCES.map((x) => x.id)).filter((x) => !maitrisees.has(x)) }] : []))),
  ]
  const nbExpertise = aptitudes.flatMap((a) => a.effets ?? []).reduce((s, e) => s + (e.type === 'special' && e.code === 'expertise' ? e.nombre ?? 2 : 0), 0)
  const expertise = nbExpertise ? { nombre: nbExpertise, parmi: [...maitrisees].filter((x) => !p.expertises.includes(x)) } : null
  let mineurs: Liste | null = null, prepares: Liste | null = null
  const niveauSortMax = sortMaxClasse(c.id, nc)
  const multiples = optionsMultiples(p, c.id, nc, choix.multiples)
  // Arcanum mystique : un sort d'occultiste de niveau 6 (11), 7 (13), 8 (15), 9 (17).
  const nivArcanum = c.aptitudes.some((a) => a.id === 'arcanum-mystique') ? niveauxArcanum(nc).find((x) => !niveauxArcanum(nc - 1).includes(x)) : undefined
  const arcanum = nivArcanum ? { niveau: nivArcanum, parmi: sortsDeListe(c.incantation?.liste ?? c.id, nivArcanum) } : null
  // RM54 : 2 sorts de magicien au grimoire à chaque niveau ; Évocateur érudit : 2 sorts d'Évocation au niveau 3,
  // puis 1 à chaque nouveau niveau d'emplacements.
  let grimoire: Besoins['grimoire'] = null
  if (c.incantation?.grimoire) {
    // Lot 8c : même règle pour l'Abjurateur, le Devin et l'Illusionniste (pack), chacun avec son école.
    const apts = (sc ? sousClasses[sc]?.aptitudes ?? [] : []).filter((a) => a.niveau <= nc)
    const code = Object.keys(ERUDITS).find((k) => apts.some((a) => aCode(a.effets, k)))
    const evocation = !code ? 0 : nc === 3 ? 2 : niveauSortMax > sortMaxClasse(c.id, nc - 1) ? 1 : 0
    const dans = new Set(p.grimoire ?? [])
    const parmi = Array.from({ length: niveauSortMax }, (_, i) => sortsDeListe(c.incantation!.liste, i + 1)).flat().filter((x) => !dans.has(x))
    // Lot 9 : un magicien pris en multiclassage commence son grimoire avec 6 sorts (aptitude Sorts du niveau 1).
    grimoire = { nombre: Math.min((nouvelle ? 6 : 2) + evocation, parmi.length), parmi, evocation, ecole: code ? ERUDITS[code] : '' }
  }
  if (c.incantation) {
    const liste = c.incantation.liste ?? c.id
    const connus = sortsConnus(p)
    const plusMineurs = (prog.colonnes['sorts-mineurs'] ?? 0) - (avant.colonnes['sorts-mineurs'] ?? 0)
    if (plusMineurs > 0) mineurs = { nombre: plusMineurs, parmi: sortsDeListe(liste, 0).filter((x) => !connus.has(x)) }
    // Les sorts de domaine qui arrivent ne comptent pas dans la limite ; s'ils étaient préparés, la place se libère.
    const domaine = new Set(sortsDeSousClasse(sc, n0.sousClasse ? n0.niveau : 0, nc))
    // Lot 9 (RM70) : seuls les sorts préparés de CETTE classe comptent (les sorts de don vont avec la première classe lanceuse).
    const premiere = classesLanceuses(p)[0]?.classe ?? c.id
    const deLaClasse = (s: Personnage['sorts'][number]) => (s.source === 'don' ? premiere === c.id : (classeDeLEntree(p, s) ?? c.id) === c.id)
    const dejaPrepares = nouvelle ? 0 : p.sorts.filter((s) => deLaClasse(s) && s.prepare && !s.toujours && !domaine.has(s.ref) && (sortRef(s.ref)?.niveau ?? 0) > 0).length
    const plus = (prog.colonnes['sorts-prepares'] ?? 0) - dejaPrepares
    // RM54 : le magicien prépare depuis son grimoire (y compris les sorts qu'il vient d'y ajouter).
    const source = c.incantation.grimoire ? new Set([...(p.grimoire ?? []), ...(choix.grimoire ?? [])]) : null
    const parmi = Array.from({ length: niveauSortMax }, (_, i) => sortsDeListe(liste, i + 1)).flat().filter((x) => !connus.has(x) && !domaine.has(x) && (!source || source.has(x)))
    if (plus > 0) prepares = { nombre: Math.min(plus, parmi.length), parmi }
  }
  return {
    classe: c.id, nouvelle, choixClasse: choixDeClasse(p), niveauClasse: nc, niveau, de: c.deDeVie, moyenne: moyenneDe(c.deDeVie),
    aptitudes: [...aptsClasse.map((a) => ({ id: a.id, nom: a.nom, cle: `${c.id}:${a.id}` })), ...aptsSc.map((a) => ({ id: a.id, nom: a.nom, cle: `${sc}:${a.id}` }))]
      .filter((a) => !/^sous-classe-de-/.test(a.id)),
    sousClasse: !n0.sousClasse && nc === c.sousClasseNiveau ? c.sousClasses : null,
    amelioration, options: options.filter((o) => !multiples.some((m) => m.id === o.id)), donStyle, bottes, competences, expertise, mineurs, prepares, niveauSortMax,
    multiples, arcanum, grimoire,
  }
}

// Les étapes de l'assistant pour ce niveau (maquettes 11a-11h) : PV toujours, le reste seulement s'il y a à choisir.
export type Etape = 'classe' | 'pv' | 'sous-classe' | 'amelioration' | 'choix' | 'sorts' | 'recap'
export function etapesMontee(b: Besoins): Etape[] {
  return [
    ...(b.choixClasse ? ['classe' as const] : []),
    'pv',
    ...(b.sousClasse ? ['sous-classe' as const] : []),
    ...(b.amelioration ? ['amelioration' as const] : []),
    ...(b.options.length || b.donStyle || b.bottes || b.competences.length || b.expertise || b.multiples.length ? ['choix' as const] : []),
    ...(b.mineurs || b.prepares || b.arcanum || b.grimoire ? ['sorts' as const] : []),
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
    for (const m of b.multiples) { const e = m.erreur(ch.multiples?.[m.id] ?? m.actuels); if (e) return e }
  }
  if (etape === 'sorts') {
    if (b.mineurs && ch.mineurs.length < b.mineurs.nombre) return `Choisis encore ${b.mineurs.nombre - ch.mineurs.length} sort(s) mineur(s).`
    if (b.grimoire) {
      const g = ch.grimoire ?? []
      if (g.length < b.grimoire.nombre) return `Ajoute encore ${b.grimoire.nombre - g.length} sort(s) à ton grimoire.`
      const evo = g.filter((x) => sortRef(x)?.ecole === b.grimoire!.ecole).length
      if (evo < b.grimoire.evocation) return `Choisis au moins ${b.grimoire.evocation} sort(s) ${deLEcole(b.grimoire.ecole)}.`
    }
    if (b.arcanum && !ch.arcanum) return `Choisis ton arcanum mystique (un sort du ${b.arcanum.niveau}e niveau).`
    if (b.prepares && ch.prepares.length < b.prepares.nombre) return `Choisis encore ${b.prepares.nombre - ch.prepares.length} sort(s) à préparer.`
  }
  return null
}

// Le personnage d'après. La copie d'avant est gardée par l'appelant (copiesNiveau, 30 jours).
export function monterNiveau(p: Personnage, ch: ChoixMontee, maintenant = new Date().toISOString()): Personnage {
  const b = besoinsMontee(p, ch)
  const n0 = classeQuiMonte(p, ch.classe)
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
  // Options multiples : la nouvelle liste remplace l'ancienne (une option a pu être remplacée).
  for (const m of b.multiples) {
    const liste = ch.multiples?.[m.id] ?? m.actuels
    const gardees = choix.filter((x) => x.type === 'option' && x.source === m.id && liste.includes(x.ref!))
    for (let i = choix.length - 1; i >= 0; i--) if (choix[i].type === 'option' && choix[i].source === m.id && !liste.includes(choix[i].ref!)) choix.splice(i, 1)
    for (const ref of liste) if (!gardees.some((x) => x.ref === ref)) ajout({ niveau: 0, type: 'option', source: m.id, ref })
  }
  if (b.arcanum && ch.arcanum) ajout({ niveau: 0, type: 'option', source: `arcanum-${b.arcanum.niveau}`, ref: ch.arcanum })
  if (b.donStyle && ch.donStyle) ajout({ niveau: 0, type: 'don', source: 'style-de-combat', ref: ch.donStyle })
  for (const c of b.competences) if (ch.competences?.[c.source]?.length) ajout({ niveau: 0, type: 'competences', source: c.source, refs: ch.competences[c.source] })
  const expertises = b.expertise ? (ch.expertises ?? []).slice(0, b.expertise.nombre) : []
  if (expertises.length) ajout({ niveau: 0, type: 'expertise', source: 'expertise', refs: expertises })
  // Sorts : on ajoute sans rien retirer (analyse du lot 4). Les sorts de domaine deviennent « toujours préparés ».
  const domaine = sortsDeSousClasse(sousClasse, n0.sousClasse ? n0.niveau : 0, nc)
  const de = ch.pv?.valeur ?? b.moyenne
  const n1 = { ...n0, niveau: nc, sousClasse, pvGagnes: [...n0.pvGagnes, de] }
  const niveaux = b.nouvelle ? [...p.niveaux, n1] : p.niveaux.map((n) => (n.classe === n0.classe ? n1 : n))
  // RM70 : les sorts d'une classe qui n'est pas la première classe lanceuse gardent leur classe.
  const premiere = niveaux.find((n) => classes[n.classe]?.incantation)?.classe
  const tag = n0.classe !== premiere ? { classe: n0.classe } : {}
  const sorts = [
    ...p.sorts.filter((s) => !domaine.includes(s.ref)),
    ...domaine.map((ref) => ({ ref, prepare: true, source: 'domaine' as const, toujours: true, ...tag })),
    ...(b.mineurs ? ch.mineurs : []).map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: true, ...tag })),
    ...(b.prepares ? ch.prepares : []).map((ref) => ({ ref, prepare: true, source: 'classe' as const, toujours: false, ...tag })),
  ]
  const q0: Personnage = {
    ...p,
    niveaux,
    choix,
    bottes: b.bottes ? [...p.bottes, ...ch.bottes] : p.bottes,
    ...(b.grimoire ? { grimoire: [...new Set([...(p.grimoire ?? []), ...(ch.grimoire ?? [])])] } : {}),
    expertises: [...p.expertises, ...expertises],
    sorts,
    modifieLe: maintenant,
  }
  // RM53 : barde, ensorceleur, occultiste remplacent un sort préparé à chaque niveau gagné (lot 9 : la classe qui monte).
  const q = rouvrirPreparation(q0, 'niveau', n0.classe)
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


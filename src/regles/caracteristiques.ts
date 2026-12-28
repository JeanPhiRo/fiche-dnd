// RM1 à RM3 (caractéristiques), formules de base, maîtrises (compétences, sauvegardes, outils), RM31 (expertise),
// RM11 (épuisement sur les jets de d20), RM33 (valeurs modifiées).
import type { Carac } from '../referentiel/schemas'
import { classes, competences as COMPETENCES, dons, historiques } from '../referentiel'
import type { Personnage } from '../donnees/personnage'
import { codeActif, effetsActifs, valeurAjustee } from './effets'

export const CARACS: Carac[] = ['for', 'dex', 'con', 'int', 'sag', 'cha']
export const NOM_CARAC: Record<Carac, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }

export function modificateur(valeur: number): number {
  return Math.floor((valeur - 10) / 2)
}

export function signe(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`
}

export const niveauTotal = (p: Personnage) => p.niveaux.reduce((s, n) => s + n.niveau, 0)

// Bonus de maîtrise selon le niveau total : +2 (1-4), +3 (5-8), +4 (9-12), +5 (13-16), +6 (17-20).
export const bonusMaitrise = (niveau: number) => 2 + Math.floor((niveau - 1) / 4)
export const maitriseDe = (p: Personnage) => bonusMaitrise(niveauTotal(p))

// RM11 (2024) : chaque niveau d'épuisement retire 2 à tous les jets de d20.
export const malusEpuisement = (p: Personnage) => -2 * p.epuisement

// RM2 + RM3 : base + bonus d'historique + augmentations des dons, plafonnées à 20 ;
// les faveurs épiques peuvent monter jusqu'à 30. RM33 : une valeur peut être modifiée à la main.
export function valeurs(p: Personnage): Record<Carac, number> {
  const r = {} as Record<Carac, number>
  const plus: Record<string, { normal: number; epique: number }> = {}
  for (const ch of p.choix) if (ch.type === 'caracteristique') {
    const epique = ch.ref ? /^faveur-/.test(ch.ref) : false
    for (const c of ch.refs ?? []) { plus[c] ??= { normal: 0, epique: 0 }; plus[c][epique ? 'epique' : 'normal'] += 1 }
  }
  // Niveau 20 : Champion primitif (barbare, FOR et CON) et Esprit et corps (moine, DEX et SAG) : +4, maximum 25.
  const niv20: Partial<Record<Carac, number>> = {
    ...(codeActif(p, 'champion-primitif') ? { for: 4, con: 4 } : {}),
    ...(codeActif(p, 'esprit-et-corps') ? { dex: 4, sag: 4 } : {}),
  }
  for (const c of CARACS) {
    let base = Math.min(20, p.caracteristiques[c] + (p.origine.bonus[c] ?? 0) + (plus[c]?.normal ?? 0))
    if (niv20[c]) base = Math.max(base, Math.min(25, base + niv20[c]))
    r[c] = valeurAjustee(p, `carac:${c}`, Math.min(30, base + (plus[c]?.epique ?? 0)))
  }
  return r
}

// Les augmentations choisies d'une caractéristique (amélioration, don, faveur), pour la feuille d'info.
export function augmentations(p: Personnage, c: Carac): { libelle: string; valeur: number }[] {
  return p.choix.flatMap((ch) => {
    const n = ch.type === 'caracteristique' ? (ch.refs ?? []).filter((x) => x === c).length : 0
    return n ? [{ libelle: `${(ch.ref && dons[ch.ref]?.nom) || 'Amélioration'} (niv. ${ch.niveau})`, valeur: n }] : []
  })
}

export type SourceMaitrise = { competence: string; source: string }

// D'où vient chaque maîtrise de compétence : historique, choix (classe, espèce, don), effets fixes.
export function maitrisesCompetences(p: Personnage): SourceMaitrise[] {
  const res: SourceMaitrise[] = []
  const hist = historiques[p.origine.historique]
  for (const c of hist?.competences ?? []) res.push({ competence: c, source: p.origine.historique })
  for (const ch of p.choix) if (ch.type === 'competences') for (const c of ch.refs ?? []) res.push({ competence: c, source: ch.source })
  for (const { effet: e, source } of effetsActifs(p))
    if (e.type === 'maitrise' && e.domaine === 'competence') for (const c of e.valeurs ?? []) res.push({ competence: c, source: source.id })
  return res
}

// Outils maîtrisés : outil d'historique, outils de classe, choix (Doué…).
export function maitrisesOutils(p: Personnage): string[] {
  const f = new Set<string>()
  const h = historiques[p.origine.historique]
  if (h && 'ref' in h.outil) f.add(h.outil.ref)
  p.niveaux.forEach((n, i) => { const c = classes[n.classe]; for (const o of (i === 0 ? c?.maitrises : c?.multiclassage ?? c?.maitrises)?.outils ?? []) f.add(o) })
  for (const ch of p.choix) if (ch.type === 'outils') for (const o of ch.refs ?? []) f.add(o)
  for (const { effet: e } of effetsActifs(p)) if (e.type === 'maitrise' && e.domaine === 'outil') for (const o of e.valeurs ?? []) f.add(o)
  return [...f]
}

export type LigneCompetence = { id: string; nom: string; carac: Carac; bonus: number; maitrise: boolean; expertise: boolean; source?: string; autres?: { libelle: string; valeur: number }[] }

export function competencesCalculees(p: Personnage, sansEpuisement = false): LigneCompetence[] {
  const v = valeurs(p)
  const pb = maitriseDe(p)
  const sources = maitrisesCompetences(p)
  // Thaumaturge (Ordre divin) : + modificateur de Sagesse (au moins +1) aux tests d'Arcanes et de Religion.
  const thaumaturge = codeActif(p, 'thaumaturge-competences') ? Math.max(1, modificateur(v.sag)) : 0
  // Lot 8a : Mage (Ordre primitif du druide) : + Sagesse (au moins +1) à Arcanes et Nature ;
  // Touche-à-tout (barde) : moitié du bonus de maîtrise aux compétences non maîtrisées.
  const mage = codeActif(p, 'mage-primitif-competences') ? Math.max(1, modificateur(v.sag)) : 0
  const touche = codeActif(p, 'touche-a-tout') ? Math.floor(pb / 2) : 0
  const malus = sansEpuisement ? 0 : malusEpuisement(p)
  return COMPETENCES.map((c) => {
    const s = sources.find((x) => x.competence === c.id)
    const expertise = p.expertises.includes(c.id)
    const autres = [
      ...(thaumaturge && (c.id === 'arcanes' || c.id === 'religion') ? [{ libelle: 'Thaumaturge (Sagesse)', valeur: thaumaturge }] : []),
      ...(mage && (c.id === 'arcanes' || c.id === 'nature') ? [{ libelle: 'Mage (Sagesse)', valeur: mage }] : []),
      ...(touche && !s ? [{ libelle: 'Touche-à-tout', valeur: touche }] : []),
    ]
    const calcule = modificateur(v[c.carac]) + (s ? pb : 0) + (s && expertise ? pb : 0) + autres.reduce((t, x) => t + x.valeur, 0) + malus
    return { id: c.id, nom: c.nom, carac: c.carac, bonus: valeurAjustee(p, `competence:${c.id}`, calcule), maitrise: !!s, expertise: !!s && expertise, source: s?.source, ...(autres.length ? { autres } : {}) }
  })
}

// RM31 : l'expertise ne se prend que sur une compétence maîtrisée, une seule fois.
export function peutExpertise(p: Personnage, competence: string): boolean {
  return maitrisesCompetences(p).some((s) => s.competence === competence) && !p.expertises.includes(competence)
}

// Sauvegardes maîtrisées : celles de la première classe (le multiclassage n'en donne pas d'autres), plus les effets.
export function sauvegardesMaitrisees(p: Personnage): Carac[] {
  const f = new Set<Carac>(classes[p.niveaux[0].classe]?.sauvegardes ?? [])
  for (const { effet: e } of effetsActifs(p)) if (e.type === 'maitrise' && e.domaine === 'sauvegarde') for (const c of e.valeurs ?? []) f.add(c as Carac)
  return [...f]
}

export function sauvegardes(p: Personnage): Record<Carac, { bonus: number; maitrise: boolean }> {
  const v = valeurs(p)
  const pb = maitriseDe(p)
  const maitrisees = sauvegardesMaitrisees(p)
  // RM32 : bonus de sauvegarde des objets magiques équipés.
  const objets = p.objets.filter((o) => o.place === 'equipe' && o.magie?.sauvegardes)
  // Lot 8a (RM58) : Aura de protection du paladin, + Charisme (au moins +1) à ses propres sauvegardes.
  const aura = codeActif(p, 'aura-de-protection') ? Math.max(1, modificateur(v.cha)) : 0
  const r = {} as Record<Carac, { bonus: number; maitrise: boolean }>
  for (const c of CARACS) {
    const magie = objets.reduce((s, o) => s + (o.magie!.sauvegardes![c] ?? 0), 0)
    const calcule = modificateur(v[c]) + (maitrisees.includes(c) ? pb : 0) + magie + aura + malusEpuisement(p)
    r[c] = { bonus: valeurAjustee(p, `sauvegarde:${c}`, calcule), maitrise: maitrisees.includes(c) }
  }
  return r
}

// Retour JeanPhi du 2026-12-18 : d'où vient le bonus d'un jet de sauvegarde, ligne par ligne (objets magiques nommés).
export function detailSauvegarde(p: Personnage, c: Carac): { libelle: string; valeur: number }[] {
  const v = valeurs(p)
  const lignes = [{ libelle: `Modificateur de ${NOM_CARAC[c]}`, valeur: modificateur(v[c]) }]
  if (sauvegardesMaitrisees(p).includes(c)) lignes.push({ libelle: 'Maîtrise', valeur: maitriseDe(p) })
  for (const o of p.objets) if (o.place === 'equipe' && o.magie?.sauvegardes?.[c]) lignes.push({ libelle: o.nom, valeur: o.magie.sauvegardes[c]! })
  if (codeActif(p, 'aura-de-protection')) lignes.push({ libelle: 'Aura de protection (Charisme)', valeur: Math.max(1, modificateur(v.cha)) })
  if (malusEpuisement(p)) lignes.push({ libelle: 'Épuisement', valeur: malusEpuisement(p) })
  const ecart = sauvegardes(p)[c].bonus - lignes.reduce((t, l) => t + l.valeur, 0)
  if (ecart) lignes.push({ libelle: 'Ajustement manuel', valeur: ecart })
  return lignes
}

// La Perception passive n'est pas un jet de d20 : l'épuisement ne la touche pas.
export const perceptionPassive = (p: Personnage) =>
  valeurAjustee(p, 'perception-passive', 10 + competencesCalculees(p, true).find((c) => c.id === 'perception')!.bonus)

// Caractéristiques principales (bordure or sur la Fiche) : celles de la première classe (lot 9 : pas celles des autres).
// « Force ou Dextérité » (guerrier) : la plus haute des deux, la première en cas d'égalité.
export function caracteristiquesPrincipales(p: Personnage): { carac: Carac; classe: string; auChoix?: Carac[] }[] {
  const v = valeurs(p)
  return p.niveaux.slice(0, 1).flatMap((n) => {
    const c = classes[n.classe]
    if (!c) return []
    const cs = c.principaleAuChoix ? [c.caracteristiquePrincipale.reduce((m, x) => (v[x] > v[m] ? x : m))] : c.caracteristiquePrincipale
    return cs.map((carac) => ({ carac, classe: c.nom, ...(c.principaleAuChoix ? { auChoix: c.caracteristiquePrincipale } : {}) }))
  })
}

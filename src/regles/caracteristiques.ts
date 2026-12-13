// RM1 à RM3, formules de base, RM31 (expertise).
import type { Carac } from '../referentiel/schemas'
import { competences as COMPETENCES, origines } from '../referentiel'
import type { Personnage } from '../donnees/personnage'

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

// RM2 + RM3 : valeur = base + bonus d'historique, plafonnée à 20.
export function valeurs(p: Personnage): Record<Carac, number> {
  const r = {} as Record<Carac, number>
  for (const c of CARACS) r[c] = Math.min(20, p.caracteristiques[c] + (p.origine.bonus[c] ?? 0))
  return r
}

export type SourceMaitrise = { competence: string; source: string }

// D'où vient chaque maîtrise de compétence : historique, classe, espèce, don.
export function maitrisesCompetences(p: Personnage): SourceMaitrise[] {
  const res: SourceMaitrise[] = []
  const hist = origines.historiques[p.origine.historique as keyof typeof origines.historiques]
  for (const c of hist?.competences ?? []) res.push({ competence: c, source: p.origine.historique })
  for (const ch of p.choix) if (ch.type === 'competences') for (const c of ch.refs ?? []) res.push({ competence: c, source: ch.source })
  return res
}

export type LigneCompetence = { id: string; nom: string; carac: Carac; bonus: number; maitrise: boolean; expertise: boolean; source?: string }

export function competencesCalculees(p: Personnage): LigneCompetence[] {
  const v = valeurs(p)
  const pb = bonusMaitrise(niveauTotal(p))
  const sources = maitrisesCompetences(p)
  return COMPETENCES.map((c) => {
    const s = sources.find((x) => x.competence === c.id)
    const expertise = p.expertises.includes(c.id)
    const bonus = modificateur(v[c.carac]) + (s ? pb : 0) + (s && expertise ? pb : 0)
    return { id: c.id, nom: c.nom, carac: c.carac, bonus, maitrise: !!s, expertise: !!s && expertise, source: s?.source }
  })
}

export function sauvegardes(p: Personnage, maitrisees: Carac[]): Record<Carac, { bonus: number; maitrise: boolean }> {
  const v = valeurs(p)
  const pb = bonusMaitrise(niveauTotal(p))
  const r = {} as Record<Carac, { bonus: number; maitrise: boolean }>
  for (const c of CARACS) r[c] = { bonus: modificateur(v[c]) + (maitrisees.includes(c) ? pb : 0), maitrise: maitrisees.includes(c) }
  return r
}

export const perceptionPassive = (p: Personnage) => 10 + competencesCalculees(p).find((c) => c.id === 'perception')!.bonus

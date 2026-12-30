// Lot 2 : tout ce qui s'applique à un personnage, avec sa source. Tous les calculs partent d'ici :
// aptitudes de classe et de sous-classe jusqu'à son niveau (et options choisies), traits d'espèce
// (et option choisie), dons, objets équipés. Les états sont traités à part (etats.ts).
import { classes, colonne, dons, especes, langues, sousClasses } from '../referentiel'
import type { Carac, Effet } from '../referentiel/schemas'
import type { Ajustement, Personnage } from '../donnees/personnage'

export type Source = { type: 'classe' | 'sous-classe' | 'espece' | 'don' | 'objet'; id: string; nom: string; classe?: string; niveau?: number }
export type EffetActif = { effet: Effet; source: Source }

export function effetsActifs(p: Personnage): EffetActif[] {
  const res: EffetActif[] = []
  const options = new Set(p.choix.filter((c) => c.type === 'option').map((c) => c.ref))
  const ajouter = (effets: Effet[] | undefined, source: Source) => { for (const effet of effets ?? []) res.push({ effet, source }) }
  for (const n of p.niveaux) {
    const c = classes[n.classe]
    if (!c) continue
    for (const a of c.aptitudes) if (a.niveau <= n.niveau) {
      const src = { type: 'classe' as const, id: a.id, nom: a.nom, classe: c.id, niveau: n.niveau }
      ajouter(a.effets, src)
      for (const o of a.options ?? []) if (options.has(o.id)) ajouter(o.effets, { ...src, nom: `${a.nom} : ${o.nom}` })
    }
    const sc = n.sousClasse ? sousClasses[n.sousClasse] : undefined
    for (const a of sc?.aptitudes ?? []) if (a.niveau <= n.niveau) {
      const src = { type: 'sous-classe' as const, id: a.id, nom: a.nom, classe: c.id, niveau: n.niveau }
      ajouter(a.effets, src)
      for (const o of a.options ?? []) if (options.has(o.id)) ajouter(o.effets, { ...src, nom: `${a.nom} : ${o.nom}` })
    }
  }
  const e = especes[p.origine.espece]
  const nivPerso = p.niveaux.reduce((s, n) => s + n.niveau, 0)
  for (const t of e?.traits ?? []) {
    if (t.niveau && nivPerso < t.niveau) continue // trait qui arrive plus tard (Vol draconique au niveau 5)
    ajouter(t.effets, { type: 'espece', id: t.id, nom: t.nom })
    for (const o of t.options ?? []) if (options.has(o.id)) ajouter(o.effets, { type: 'espece', id: t.id, nom: `${t.nom} : ${o.nom}` })
  }
  for (const ch of p.choix) if (ch.type === 'don' && ch.ref && dons[ch.ref]) ajouter(dons[ch.ref].effets, { type: 'don', id: ch.ref, nom: dons[ch.ref].nom })
  for (const o of p.objets) if (o.place === 'equipe' && o.magie) {
    const src = { type: 'objet' as const, id: o.id, nom: o.nom }
    for (const r of o.magie.resistances ?? []) res.push({ effet: { type: 'resistance', degats: r }, source: src })
  }
  return res
}

// Calculs dédiés : un code du référentiel est actif si une aptitude, un trait ou un don le porte.
export const effetsSpeciaux = (p: Personnage, code: string) =>
  effetsActifs(p).filter((x): x is EffetActif & { effet: Extract<Effet, { type: 'special' }> } => x.effet.type === 'special' && x.effet.code === code)
export const codeActif = (p: Personnage, code: string) => effetsSpeciaux(p, code).length > 0
// Nom de ce qui relance les 1 sur les dés de soins des sorts (don « Guérisseur »), ou undefined.
export const sourceRelance1 = (p: Personnage) => effetsSpeciaux(p, 'relance-1-soins')[0]?.source.nom

// Somme des bonus chiffrés d'une cible (« vitesse », « ca-en-armure », « pv-max-par-niveau »…).
export const bonus = (p: Personnage, cible: string) =>
  effetsActifs(p).reduce((s, x) => s + (x.effet.type === 'bonus' && x.effet.cible === cible ? x.effet.valeur : 0), 0)

// Langues choisies, plus celles des classes : druidique, argot des voleurs (aussi en multiclassage et pour les personnages déjà créés).
export const languesConnues = (p: Personnage) => [...new Set([...p.origine.langues, ...['druidique', 'argot-des-voleurs'].filter((l) => codeActif(p, l))])]
// Le Roublard connaît une langue de plus, au choix, rangée avec les autres : commun + 2 + 1. Vrai tant qu'elle n'est pas choisie.
export const langueAChoisir = (p: Personnage) => codeActif(p, 'argot-des-voleurs') && p.origine.langues.length < 4
// La langue au choix du Roublard : courante ou rare, sauf ce qu'il connaît déjà.
export const languesDeRoublard = () => langues.filter((l) => l.id !== 'commun' && l.id !== 'argot-des-voleurs').map((l) => l.id)

// Drakéide : la résistance suit l'ascendance draconique choisie (table du SRD).
const ASCENDANCE: Record<string, string> = { airain: 'feu', argent: 'froid', blanc: 'froid', bleu: 'foudre', bronze: 'foudre', cuivre: 'acide', noir: 'acide', or: 'feu', rouge: 'feu', vert: 'poison' }
export const degatsAscendance = (p: Personnage) => ASCENDANCE[p.choix.find((c) => c.type === 'option' && c.source === 'ascendance-draconique')?.ref ?? '']
// Protégé de dame Nature (Cercle de la Terre, niveau 10) : la résistance suit le terrain actuel.
const TERRAIN: Record<string, string> = { 'terres-arides': 'feu', 'terres-polaires': 'froid', 'terres-temperees': 'foudre', 'terres-tropicales': 'poison' }
// Le type de dégâts d'une résistance, quand il dépend d'un autre choix.
export function degatsResistance(p: Personnage, degats: string): string {
  if (degats === 'ascendance') return degatsAscendance(p) ?? 'selon ton ascendance'
  if (degats === 'terrain') return TERRAIN[p.choix.find((c) => c.type === 'option' && c.source === 'sorts-du-cercle-de-la-terre')?.ref ?? ''] ?? 'selon ton terrain'
  return degats
}
// Lot 7 : un mode activé à la main (« rage »).
export const enMode = (p: Personnage, mode: string) => !!p.modes?.includes(mode)
// Rage : résistance aux dégâts contondants, perforants et tranchants.
export const RESISTANCES_RAGE = ['contondants', 'perforants', 'tranchants']
export const resistances = (p: Personnage) =>
  [...new Set([
    ...effetsActifs(p).flatMap((x) => (x.effet.type === 'resistance' ? [degatsResistance(p, x.effet.degats)] : [])),
    ...(enMode(p, 'rage') && codeActif(p, 'rage') ? RESISTANCES_RAGE : []),
  ])]

// Retour JeanPhi du 2026-12-18 : chaque résistance avec ce qui la donne (objet équipé, trait, aptitude, Rage).
export function resistancesDetaillees(p: Personnage): { degats: string; sources: { nom: string; type: Source['type'] | 'mode' }[] }[] {
  const m = new Map<string, { nom: string; type: Source['type'] | 'mode' }[]>()
  const ajouter = (d: string, src: { nom: string; type: Source['type'] | 'mode' }) => m.set(d, [...(m.get(d) ?? []), src])
  for (const x of effetsActifs(p)) if (x.effet.type === 'resistance')
    ajouter(degatsResistance(p, x.effet.degats), { nom: x.source.nom, type: x.source.type })
  if (enMode(p, 'rage') && codeActif(p, 'rage')) for (const d of RESISTANCES_RAGE) ajouter(d, { nom: 'Rage', type: 'mode' })
  return [...m].map(([degats, sources]) => ({ degats, sources }))
}

export const niveauDeClasse = (p: Personnage, classe: string) => p.niveaux.find((n) => n.classe === classe)?.niveau ?? 0

// ---------- RM9, RM10 : ressources à utilisations limitées ----------
export type Ressource = { id: string; nom: string; total: number; restants: number; recharge: 'repos-court' | 'repos-long'; reposCourt: number; source: Source }

export function ressources(p: Personnage, bonusMaitrise: number, mods?: Partial<Record<Carac, number>>): Ressource[] {
  const res: Ressource[] = []
  for (const { effet: e, source } of effetsActifs(p)) {
    if (e.type !== 'utilisations') continue
    // Lot 9 : la même aptitude venue d'une autre classe (Conduit divin du clerc et du paladin) est une ressource à part.
    const id = !res.some((r) => r.id === source.id) ? source.id : res.some((r) => r.id === source.id && r.source.classe !== source.classe) ? `${source.classe}:${source.id}` : null
    if (!id || res.some((r) => r.id === id)) continue
    const niv = source.classe ? niveauDeClasse(p, source.classe) : 0
    const n = e.nombre
    const total = typeof n === 'number' ? n
      : n === 'maitrise' ? bonusMaitrise
      : 'carac' in n ? Math.max(1, mods?.[n.carac] ?? 0)
      : 'colonne' in n ? colonne(source.classe ?? '', niv, n.colonne)
      : Object.entries(n.parNiveau).filter(([k]) => niv >= Number(k)).reduce((m, [, v]) => Math.max(m, v), 0)
    if (total <= 0) continue
    res.push({ id, nom: id === source.id ? source.nom : `${source.nom} (${classes[source.classe ?? '']?.nom ?? source.classe})`, total, restants: Math.max(0, total - (p.ressources[id] ?? 0)), recharge: e.courtDesNiveau && niv >= e.courtDesNiveau ? 'repos-court' : e.recharge, reposCourt: e.reposCourt ?? 0, source })
  }
  return res
}

// ---------- RM33 : valeurs modifiées à la main ----------
export type Valeur = { valeur: number; calcule: number; ajustement?: Ajustement }
export function ajuste(p: Personnage, cle: string, calcule: number): Valeur {
  const a = p.ajustements?.[cle]
  if (!a) return { valeur: calcule, calcule }
  return { valeur: a.mode === 'remplacer' ? a.valeur : calcule + a.valeur, calcule, ajustement: a }
}
export const valeurAjustee = (p: Personnage, cle: string, calcule: number) => ajuste(p, cle, calcule).valeur

// RM22, RM23 : poser ou retirer une valeur modifiée à la main.
export function poserAjustement(p: Personnage, cle: string, a: Ajustement | null): Personnage {
  const reste = { ...(p.ajustements ?? {}) }
  delete reste[cle]
  return { ...p, ajustements: a ? { ...reste, [cle]: a } : reste }
}
export const estModifie = (p: Personnage, cle: string) => !!p.ajustements?.[cle]

// Cercle de la Terre : le terrain (aride, polaire, tempéré, tropical) se rechoisit à chaque repos long.
import { sousClasses } from '../referentiel'
import type { Effet } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'

export type SortsParNiveau = { niveau: number; ids: string[] }[]
// Sorts donnés par une option d'aptitude, rangés par niveau de classe où ils arrivent.
export function sortsDeLOption(effets: Effet[] | undefined, niveau: number): SortsParNiveau {
  const parNiveau = new Map<number, string[]>()
  for (const e of effets ?? []) if (e.type === 'sort') parNiveau.set(e.niveau ?? niveau, [...(parNiveau.get(e.niveau ?? niveau) ?? []), e.sort])
  return [...parNiveau].sort(([x], [y]) => x - y).map(([n, ids]) => ({ niveau: n, ids }))
}

const SOURCE = 'sorts-du-cercle-de-la-terre'
export type Terrain = { id: string; nom: string; sorts: SortsParNiveau }

// null : pas un druide du Cercle de la Terre (ou pas encore de niveau 3).
export function terrains(p: Personnage): { actuel?: string; options: Terrain[] } | null {
  const n = p.niveaux.find((x) => x.sousClasse === 'cercle-de-la-terre')
  const a = n && sousClasses['cercle-de-la-terre']?.aptitudes.find((x) => x.id === SOURCE && x.niveau <= n.niveau)
  if (!a) return null
  return {
    actuel: p.choix.find((c) => c.type === 'option' && c.source === SOURCE)?.ref,
    options: (a.options ?? []).map((o) => ({ id: o.id, nom: o.nom, sorts: sortsDeLOption(o.effets, a.niveau) })),
  }
}

export function changerTerrain(p: Personnage, id: string): Personnage {
  const t = terrains(p)
  if (!t || id === t.actuel || !t.options.some((o) => o.id === id)) return p
  const garde = (c: Personnage['choix'][number]) => c.type === 'option' && c.source === SOURCE
  return { ...p, choix: t.actuel ? p.choix.map((c) => (garde(c) ? { ...c, ref: id } : c)) : [...p.choix, { niveau: 0, type: 'option', source: SOURCE, ref: id }] }
}

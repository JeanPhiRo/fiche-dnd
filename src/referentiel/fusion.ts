// Lot 6b : fusion des packs et de Mes contenus avec le SRD (RM41, RM42), chargée à la demande
// (seulement si un pack ou un contenu existe), pour ne pas peser sur le démarrage.
import { SOUS_CLASSES_SRD, classes, dons, especes, historiques, interne, sorts, sousClasses, type Contenus, type Source, type Textes } from './index'

const { parId, charges, textesEnPlus, textesSortsEnPlus, sources, pages } = interne
// Identifiants du SRD, figés avant toute fusion : un pack ne peut pas les remplacer.
const idsSrd = new Set<string>([...sorts.map((x) => x.id), ...SOUS_CLASSES_SRD, ...Object.keys(historiques), ...Object.keys(especes), ...Object.keys(dons)])
export const estSrd = (id: string) => idsSrd.has(id)
export function fusionner(c: Contenus, t: Textes | undefined, source: Exclude<Source, 'srd'>) {
  for (const x of c.sorts ?? []) if (!idsSrd.has(x.id)) {
    const i = sorts.findIndex((y) => y.id === x.id)
    if (i >= 0) sorts[i] = x; else sorts.push(x)
    parId.sorts.set(x.id, x); sources.set(x.id, source)
  }
  for (const [liste, table] of [[c.sousClasses, sousClasses], [c.historiques, historiques], [c.especes, especes], [c.dons, dons]] as const)
    for (const x of (liste ?? []) as { id: string }[]) if (!idsSrd.has(x.id)) { (table as Record<string, unknown>)[x.id] = x; sources.set(x.id, source) }
  for (const sc of c.sousClasses ?? []) {
    const cl = classes[sc.classe]
    if (cl && !cl.sousClasses.includes(sc.id)) cl.sousClasses.push(sc.id)
  }
  Object.assign(textesSortsEnPlus, t?.sorts)
  for (const [id, n] of Object.entries(t?.pages ?? {})) pages.set(id, n)
  for (const f of ['classes', 'origines'] as const) if (t?.[f]) {
    textesEnPlus[f] = { ...textesEnPlus[f], ...t[f] }
    if (charges[f]) Object.assign(charges[f]!, t[f])
  }
}

// Retrait d'un pack ou d'un contenu (jamais un élément du SRD).
export function oublier(ids: string[]) {
  for (const id of ids) {
    if (idsSrd.has(id) || !sources.has(id)) continue
    const i = sorts.findIndex((y) => y.id === id)
    if (i >= 0) sorts.splice(i, 1)
    parId.sorts.delete(id)
    for (const table of [sousClasses, historiques, especes, dons] as Record<string, unknown>[]) delete table[id]
    for (const c of Object.values(classes)) c.sousClasses = c.sousClasses.filter((x) => x !== id)
    sources.delete(id)
  }
}

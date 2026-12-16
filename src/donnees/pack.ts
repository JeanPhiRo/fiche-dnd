// Lot 6b (RM41) : le format d'un pack privé et sa vérification. Chargé à la demande (import seulement).
// Seul le FORMAT est dans le code public : aucun contenu du Manuel des joueurs n'est dans le dépôt.
import { z } from 'zod'
import { Don, Espece, Historique, Sort, SousClasse, TexteSort } from '../referentiel/schemas'
import type { Contenus, Textes } from '../referentiel'
import { estSrd } from '../referentiel/fusion'

export const FORMAT_PACK = 'fiche-dnd-pack'

export const Pack = z.object({
  format: z.literal(FORMAT_PACK),
  versionSchema: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/),
  nom: z.string().min(1),
  version: z.string().min(1),
  source: z.string().optional(),
  // Pack embarqué dans l'export d'un personnage : seulement les éléments qu'il utilise (RM45).
  partiel: z.boolean().optional(),
  importeLe: z.string().optional(),
  contenus: z.object({
    sorts: z.array(Sort).optional(),
    sousClasses: z.array(SousClasse).optional(),
    historiques: z.array(Historique).optional(),
    especes: z.array(Espece).optional(),
    dons: z.array(Don).optional(),
  }),
  textes: z.object({
    sorts: z.record(z.string(), TexteSort).optional(),
    classes: z.record(z.string(), z.string()).optional(),
    origines: z.record(z.string(), z.string()).optional(),
    pages: z.record(z.string(), z.number().int()).optional(),
  }).optional(),
})
export type Pack = z.infer<typeof Pack>

export const idsDuPack = (p: { contenus: Contenus }) => Object.values(p.contenus).flatMap((l) => (l ?? []).map((x: { id: string }) => x.id))

// Ce que le pack apporte, en mots (« 3 domaines, 31 sorts… »).
export function resumePack(p: { contenus: Contenus }): string {
  const c = p.contenus
  const n = (l: unknown[] | undefined, un: string, plusieurs: string) => (l?.length ? `${l.length} ${l.length > 1 ? plusieurs : un}` : '')
  return [n(c.sousClasses, 'sous-classe', 'sous-classes'), n(c.sorts, 'sort', 'sorts'), n(c.historiques, 'historique', 'historiques'),
    n(c.especes, 'espèce', 'espèces'), n(c.dons, 'don', 'dons')].filter(Boolean).join(', ') || 'aucun élément'
}

// Lecture d'un fichier de pack : forme, puis identifiants (jamais un identifiant du SRD, jamais deux fois le même).
export function lirePack(texte: string): { ok: true; pack: Pack } | { ok: false; erreur: string } {
  let brut: unknown
  try { brut = JSON.parse(texte) } catch { return { ok: false, erreur: 'Ce fichier n’est pas un fichier .json lisible.' } }
  if ((brut as { format?: string })?.format !== FORMAT_PACK) return { ok: false, erreur: 'Ce fichier n’est pas un pack Fiche D&D.' }
  const r = Pack.safeParse(brut)
  if (!r.success) return { ok: false, erreur: `Ce pack est abîmé ou incomplet (${r.error.issues[0]?.path.join(' › ') ?? '?'}).` }
  const ids = idsDuPack(r.data)
  const srd = ids.filter(estSrd)
  if (srd.length) return { ok: false, erreur: `Ce pack essaie de remplacer des éléments du SRD : ${srd.slice(0, 3).join(', ')}.` }
  const vus = new Set<string>()
  const doublon = ids.find((i) => (vus.has(i) ? true : (vus.add(i), false)))
  if (doublon) return { ok: false, erreur: `L’identifiant « ${doublon} » apparaît deux fois dans le pack.` }
  return { ok: true, pack: r.data }
}

// Les éléments du pack qu'un personnage utilise (pour l'embarquer dans son export).
export function extraitPour(p: Pack, fiche: string): Pack | null {
  const garde = <T extends { id: string }>(l?: T[]) => l?.filter((x) => fiche.includes(`"${x.id}"`))
  const contenus = { sorts: garde(p.contenus.sorts), sousClasses: garde(p.contenus.sousClasses), historiques: garde(p.contenus.historiques),
    especes: garde(p.contenus.especes), dons: garde(p.contenus.dons) }
  const ids = new Set(idsDuPack({ contenus }))
  if (!ids.size) return null
  const prefixe = (cle: string) => [...ids].some((i) => cle === i || cle.startsWith(`${i}:`) || cle === `historique:${i}` || cle === `espece:${i}` || cle === `don:${i}`)
  const filtre = <T,>(r?: Record<string, T>) => (r ? Object.fromEntries(Object.entries(r).filter(([k]) => prefixe(k))) : undefined)
  const t = p.textes
  const textes: Textes | undefined = t && { sorts: filtre(t.sorts), classes: filtre(t.classes), origines: filtre(t.origines), pages: filtre(t.pages) }
  return { ...p, partiel: true, contenus, textes }
}

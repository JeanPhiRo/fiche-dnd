// RM34 (journal) et RM35 (compagnons) : une campagne garde ses notes et ses compagnons.
// Le résumé = « En bref » écrit à la main + les points clés de toutes les notes, regroupés par type (sans IA).
import type { Campagne, Compagnon, Note, TypePoint } from '../donnees/campagne'
export type { Campagne, Compagnon, Note, PointCle, TypePoint } from '../donnees/campagne'
export { campagneDe } from '../donnees/campagne'
export const TYPES_POINT: { id: TypePoint; nom: string; pluriel: string }[] = [
  { id: 'pnj', nom: 'PNJ', pluriel: 'PNJ' }, { id: 'lieu', nom: 'Lieu', pluriel: 'Lieux' }, { id: 'indice', nom: 'Indice', pluriel: 'Indices' },
  { id: 'objet', nom: 'Objet', pluriel: 'Objets' }, { id: 'quete', nom: 'Quête', pluriel: 'Quêtes' },
]
export const nouvelleCampagne = (nom = 'Ma campagne', description = '', enBref = ''): Campagne => ({ id: `c_${crypto.randomUUID().slice(0, 8)}`, nom, description, enBref, notes: [], compagnons: [] })
export const aujourdhui = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const nouvelleNote = (): Note => ({ id: `n_${crypto.randomUUID().slice(0, 8)}`, titre: '', date: aujourdhui(), recit: '', points: [] })
export const nouveauCompagnon = (): Compagnon => ({ id: `k_${crypto.randomUUID().slice(0, 8)}`, nom: '', joueur: '', classe: '', niveau: null, espece: '', alignement: '', notes: '' })

// Notes les plus récentes d'abord (date, puis ordre d'écriture).
export const notesTriees = (c: Campagne) => [...c.notes].map((n, i) => ({ n, i })).sort((a, b) => b.n.date.localeCompare(a.n.date) || b.i - a.i).map((x) => x.n)

const cle = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

// Un même point clé cité dans plusieurs notes n'apparaît qu'une fois (texte comparé sans accents ni majuscules).
export type EntreeResume = { texte: string; notes: string[] }
export function resume(c: Campagne): { type: (typeof TYPES_POINT)[number]; entrees: EntreeResume[] }[] {
  return TYPES_POINT.map((t) => {
    const parCle = new Map<string, EntreeResume>()
    for (const n of notesTriees(c).reverse())
      for (const pt of n.points) if (pt.type === t.id && pt.texte.trim()) {
        const k = cle(pt.texte)
        const e = parCle.get(k) ?? { texte: pt.texte.trim(), notes: [] }
        if (!e.notes.includes(n.id)) e.notes.push(n.id)
        parCle.set(k, e)
      }
    return { type: t, entrees: [...parCle.values()].sort((a, b) => a.texte.localeCompare(b.texte, 'fr')) }
  }).filter((g) => g.entrees.length > 0)
}

// Deux mots clés identiques sans accents ni majuscules désignent le même point clé.
export const memeMotCle = (a: string, b: string) => cle(a) === cle(b)
// Mots clés déjà employés pour un type dans la campagne (une fois chacun, ordre alphabétique).
export function motsCles(c: Campagne, type: TypePoint): string[] {
  return resume(c).find((g) => g.type.id === type)?.entrees.map((e) => e.texte) ?? []
}

// Listes des fiches de compagnon (SRD 5.2.1) ; « Autre » laisse écrire.
export const CLASSES_SRD = ['Barbare', 'Barde', 'Clerc', 'Druide', 'Ensorceleur', 'Guerrier', 'Magicien', 'Moine', 'Occultiste', 'Paladin', 'Rôdeur', 'Roublard']
export const ESPECES_SRD = ['Drakéide', 'Elfe', 'Gnome', 'Goliath', 'Halfelin', 'Humain', 'Nain', 'Orc', 'Tieffelin']
export const ALIGNEMENTS = ['Loyal bon', 'Neutre bon', 'Chaotique bon', 'Loyal neutre', 'Neutre', 'Chaotique neutre', 'Loyal mauvais', 'Neutre mauvais', 'Chaotique mauvais']

// ---------- RM68 (2026-12-19) : les campagnes du personnage ----------
// Le niveau de début et de fin appartiennent au personnage : une campagne peut être partagée par plusieurs.
export type Participation = { id: string; niveauDebut: number; niveauFin: number | null }
type AvecCampagnes = { campagne: string | null; campagnes?: Participation[]; niveaux: { niveau: number }[] }
const niveauDe = (p: AvecCampagnes) => p.niveaux.reduce((s, n) => s + n.niveau, 0)

// Les campagnes du personnage ; une ancienne fiche n'a que « campagne » : en cours, commencée au niveau actuel.
export function participations(p: AvecCampagnes): Participation[] {
  if (p.campagnes) return p.campagnes
  return p.campagne ? [{ id: p.campagne, niveauDebut: niveauDe(p), niveauFin: null }] : []
}
// En cours d'abord (dans l'ordre où le personnage les a rejointes), puis terminées, la plus récente en premier.
export const participationsTriees = (p: AvecCampagnes) => {
  const l = participations(p)
  return [...l.filter((x) => x.niveauFin === null), ...l.filter((x) => x.niveauFin !== null).reverse().sort((a, b) => b.niveauFin! - a.niveauFin!)]
}
// « campagne » garde la première campagne en cours, pour les écrans et les exports d'avant.
function avec<P extends AvecCampagnes>(p: P, campagnes: Participation[]): P {
  return { ...p, campagnes, campagne: campagnes.find((x) => x.niveauFin === null)?.id ?? null }
}
export function rejoindreCampagne<P extends AvecCampagnes>(p: P, id: string): P {
  const l = participations(p)
  return l.some((x) => x.id === id) ? p : avec(p, [...l, { id, niveauDebut: niveauDe(p), niveauFin: null }])
}
export const majParticipation = <P extends AvecCampagnes>(p: P, id: string, x: Partial<Omit<Participation, 'id'>>): P =>
  avec(p, participations(p).map((y) => (y.id === id ? { ...y, ...x } : y)))
export const terminerCampagne = <P extends AvecCampagnes>(p: P, id: string, niveauFin = niveauDe(p)) => majParticipation(p, id, { niveauFin })
export const reprendreCampagne = <P extends AvecCampagnes>(p: P, id: string) => majParticipation(p, id, { niveauFin: null })
export const quitterCampagne = <P extends AvecCampagnes>(p: P, id: string): P => avec(p, participations(p).filter((x) => x.id !== id))
export const niveauActuel = niveauDe
export const libelleNiveaux = (x: Participation) => (x.niveauFin === null ? `Commencée au niveau ${x.niveauDebut} · en cours` : x.niveauFin === x.niveauDebut ? `Jouée au niveau ${x.niveauDebut}` : `Niveaux ${x.niveauDebut} → ${x.niveauFin}`)

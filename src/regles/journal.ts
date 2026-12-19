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

// Listes des fiches de compagnon (SRD 5.2.1) ; « Autre » laisse écrire.
export const CLASSES_SRD = ['Barbare', 'Barde', 'Clerc', 'Druide', 'Ensorceleur', 'Guerrier', 'Magicien', 'Moine', 'Occultiste', 'Paladin', 'Rôdeur', 'Roublard']
export const ESPECES_SRD = ['Drakéide', 'Elfe', 'Gnome', 'Goliath', 'Halfelin', 'Humain', 'Nain', 'Orc', 'Tieffelin']
export const ALIGNEMENTS = ['Loyal bon', 'Neutre bon', 'Chaotique bon', 'Loyal neutre', 'Neutre', 'Chaotique neutre', 'Loyal mauvais', 'Neutre mauvais', 'Chaotique mauvais']

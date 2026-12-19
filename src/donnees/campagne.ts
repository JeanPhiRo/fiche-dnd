// Lot 6a : forme d'une campagne (notes et compagnons dedans), gardée légère pour le démarrage.
export type TypePoint = 'pnj' | 'lieu' | 'indice' | 'objet' | 'quete'
// texte = le mot clé (repris d'une note à l'autre), description = ce que la note en dit (2026-12-19).
export type PointCle = { type: TypePoint; texte: string; description?: string }
export type Note = { id: string; titre: string; date: string; recit: string; points: PointCle[] }
export type Compagnon = {
  id: string; nom: string; joueur: string; classe: string; niveau: number | null; espece: string
  alignement: string; notes: string; portrait?: string
}
export type Campagne = { id: string; nom: string; description: string; enBref: string; notes: Note[]; compagnons: Compagnon[] }


// Une campagne lue de la base ou d'un fichier : les champs absents prennent leur valeur vide.
export function campagneDe(x: { id: string; [k: string]: unknown }): Campagne {
  return { nom: 'Ma campagne', description: '', enBref: '', notes: [], compagnons: [], ...(x as Partial<Campagne>), id: x.id }
}


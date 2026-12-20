// Lot 8b : ce que les ressources du magicien, de l'ensorceleur et de l'occultiste font d'autre que
// compter des utilisations : créer ou convertir des emplacements (points de sorcellerie), en récupérer
// (Restauration magique, Rouerie magique), regagner des points (Restauration ensorcelée).
import type { Personnage } from '../donnees/personnage'
import { niveauDeClasse } from './effets'
import { changerRessource, ressources } from './repos'
import { emplacements, rendreEmplacements } from './sorts'

export const POINTS = 'reserve-arcanique'
// Création d'emplacements de sort (SRD) : niveau → coût en points, niveau d'ensorceleur minimum.
export const CREATION: Record<number, { cout: number; niveauMin: number }> = {
  1: { cout: 2, niveauMin: 2 }, 2: { cout: 3, niveauMin: 3 }, 3: { cout: 5, niveauMin: 5 }, 4: { cout: 6, niveauMin: 7 }, 5: { cout: 7, niveauMin: 9 },
}
export const points = (p: Personnage) => ressources(p).find((r) => r.id === POINTS)

// Niveaux d'emplacement que l'ensorceleur peut créer maintenant (assez de points, niveau suffisant).
export function creationsPossibles(p: Personnage): { niveau: number; cout: number; possible: boolean }[] {
  const pts = points(p)
  const niv = niveauDeClasse(p, 'ensorceleur')
  if (!pts) return []
  return Object.entries(CREATION).filter(([, c]) => niv >= c.niveauMin).map(([n, c]) => ({ niveau: Number(n), cout: c.cout, possible: pts.restants >= c.cout }))
}

export function creerEmplacement(p: Personnage, niveau: number): Personnage | null {
  const c = creationsPossibles(p).find((x) => x.niveau === niveau)
  const pts = points(p)
  if (!c?.possible || !pts) return null
  const q = changerRessource(p, POINTS, pts.restants - c.cout)
  return { ...q, emplacementsCrees: { ...(p.emplacementsCrees ?? {}), [niveau]: (p.emplacementsCrees?.[String(niveau)] ?? 0) + 1 } }
}

// Convertir un emplacement non dépensé en points (autant que son niveau), sans dépasser le maximum.
export function convertirEmplacement(p: Personnage, niveau: number): Personnage | null {
  const pts = points(p)
  const e = emplacements(p).find((x) => x.niveau === niveau)
  if (!pts || !e || e.restants === 0 || pts.restants >= pts.total) return null
  const depenses = { ...p.emplacementsDepenses, [niveau]: (p.emplacementsDepenses[String(niveau)] ?? 0) + 1 }
  return changerRessource({ ...p, emplacementsDepenses: depenses }, POINTS, Math.min(pts.total, pts.restants + niveau))
}

// Restauration magique : emplacements dépensés à récupérer, somme des niveaux ≤ moitié du niveau de magicien
// (arrondie au supérieur), aucun du 6e niveau ou plus.
export const budgetRestauration = (p: Personnage) => Math.ceil(niveauDeClasse(p, 'magicien') / 2)
export function restaurationMagique(p: Personnage, choix: Record<number, number>): Personnage | null {
  const somme = Object.entries(choix).reduce((s, [n, k]) => s + Number(n) * k, 0)
  if (somme === 0 || somme > budgetRestauration(p)) return null
  let q = p
  for (const [n, k] of Object.entries(choix)) {
    const e = emplacements(p).find((x) => x.niveau === Number(n))
    if (!k) continue
    if (Number(n) >= 6 || !e || e.total - e.restants < k) return null
    q = rendreEmplacements(q, Number(n), k)
  }
  return q
}

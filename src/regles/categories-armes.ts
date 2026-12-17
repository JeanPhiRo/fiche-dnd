import type { Arme } from '../referentiel/schemas'

// Catégories de maîtrise d'arme (classes, espèces, dons, contenus libres) :
// « courantes », « guerre », et deux restrictions du SRD 5.2.1 sur les armes de guerre :
// « guerre-legere » (moine : propriété Légère) et « guerre-finesse-legere » (roublard : Finesse ou Légère).
export const CATEGORIES_ARMES: Record<string, string> = {
  courantes: 'armes courantes',
  guerre: 'armes de guerre',
  'guerre-legere': 'armes de guerre Légères',
  'guerre-finesse-legere': 'armes de guerre Finesse ou Légères',
}

const a = (x: Arme, p: string) => x.proprietes.some((y) => y.startsWith(p))
export function armeDansCategories(x: Arme, cats: Iterable<string>): boolean {
  const c = new Set(cats)
  if (x.categorie === 'courante') return c.has('courantes')
  return c.has('guerre') || (c.has('guerre-legere') && a(x, 'Légère')) || (c.has('guerre-finesse-legere') && (a(x, 'Légère') || a(x, 'Finesse')))
}

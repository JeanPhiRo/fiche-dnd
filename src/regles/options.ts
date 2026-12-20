// Lot 8b (RM56) : options de classe à choix multiples, avec prérequis (Métamagie, Manifestations occultes).
// Combien en avoir à un niveau, lesquelles sont permises, et ce qui bloque une liste choisie.
import { classes, colonne, sort as sortRef } from '../referentiel'
import type { Aptitude } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'

export type OptionChoix = { id: string; nom: string; cout?: number; grise?: string }
export type BesoinOptions = {
  id: string
  nom: string
  nombre: number // combien en avoir en tout après ce niveau
  actuels: string[] // celles déjà choisies avant
  options: OptionChoix[]
  erreur: (liste: string[]) => string | null
}

// Combien d'options une aptitude donne à un niveau de classe.
export function nombreOptions(classe: string, a: Aptitude, niveauClasse: number): number {
  const m = a.choixMultiples
  if (m === undefined) return 0
  if (typeof m === 'object') return colonne(classe, niveauClasse, m.colonne)
  const c = classes[classe]
  // Un nombre : autant à chaque fois que l'aptitude revient dans la table (Métamagie : 2 au niveau 2, 10 et 17).
  return c.progression.slice(0, niveauClasse).filter((r) => r.aptitudes.some((x) => x.id === a.id)).length * m
}

// Pourquoi une option n'est pas permise (null = permise). `liste` : les options retenues ; `mineurs` : sorts mineurs connus.
export function raisonGrise(a: Aptitude, id: string, niveauClasse: number, liste: string[], mineurs: string[]): string | null {
  const o = a.options?.find((x) => x.id === id)
  const pre = o?.prerequis
  if (!pre) return null
  if (pre.niveau && niveauClasse < pre.niveau) return `Niveau ${pre.niveau}`
  if (pre.option && !liste.includes(pre.option)) return `Demande ${a.options?.find((x) => x.id === pre.option)?.nom ?? pre.option}`
  if (pre.texte) {
    const attaque = /jet d’attaque/.test(pre.texte)
    const ok = mineurs.some((m) => { const s = sortRef(m); return !!s?.calcul.degats && (!attaque || s.calcul.type === 'attaque') })
    if (!ok) return attaque ? 'Demande un sort mineur à jet d’attaque qui inflige des dégâts' : 'Demande un sort mineur qui inflige des dégâts'
  }
  return null
}

export function besoinOptions(classe: string, a: Aptitude, niveauClasse: number, actuels: string[], mineurs: string[], nouvelle?: string[]): BesoinOptions {
  const nombre = nombreOptions(classe, a, niveauClasse)
  const liste = nouvelle ?? actuels
  const options = (a.options ?? []).map((o) => ({ id: o.id, nom: o.nom, ...(o.cout ? { cout: o.cout } : {}), ...(raisonGrise(a, o.id, niveauClasse, liste, mineurs) ? { grise: raisonGrise(a, o.id, niveauClasse, liste, mineurs)! } : {}) }))
  const erreur = (l: string[]) => {
    if (l.length < nombre) return `${a.nom} : choisis encore ${nombre - l.length} option${nombre - l.length > 1 ? 's' : ''}.`
    if (l.length > nombre) return `${a.nom} : ${nombre} options au plus, retires-en ${l.length - nombre}.`
    const retirees = actuels.filter((x) => !l.includes(x)).length
    if (retirees > 1) return `${a.nom} : tu ne peux remplacer qu’une option par niveau.`
    for (const x of l) { const r = raisonGrise(a, x, niveauClasse, l, mineurs); if (r) return `${a.options?.find((o) => o.id === x)?.nom ?? x} : ${r[0].toLowerCase()}${r.slice(1)}.` }
    return null
  }
  return { id: a.id, nom: a.nom, nombre, actuels, options, erreur }
}

// Les aptitudes à choix multiples qui demandent un choix à ce niveau de classe (il en manque).
export function optionsMultiples(p: Personnage, classe: string, niveauClasse: number, nouvelles: Record<string, string[]> = {}): BesoinOptions[] {
  const c = classes[classe]
  const mineurs = p.sorts.filter((s) => (sortRef(s.ref)?.niveau ?? 1) === 0).map((s) => s.ref)
  return (c?.aptitudes ?? []).filter((a) => a.choixMultiples !== undefined && a.niveau <= niveauClasse).flatMap((a) => {
    const actuels = p.choix.filter((x) => x.type === 'option' && x.source === a.id).map((x) => x.ref!)
    return nombreOptions(classe, a, niveauClasse) > actuels.length ? [besoinOptions(classe, a, niveauClasse, actuels, mineurs, nouvelles[a.id])] : []
  })
}

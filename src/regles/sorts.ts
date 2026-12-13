// RM13 à RM16 : incantation, emplacements, préparation, sorts mineurs, Disciple de la Vie.
import { classes, sort as sortRef } from '../referentiel'
import type { Sort } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { bonusMaitrise, modificateur, niveauTotal, valeurs } from './caracteristiques'

const classePrincipale = (p: Personnage) => p.niveaux[0]
const progression = (p: Personnage) => {
  const n = classePrincipale(p)
  return classes[n.classe].progression[n.niveau - 1]
}

export function incantation(p: Personnage) {
  const c = classes[classePrincipale(p).classe]
  const mod = modificateur(valeurs(p)[c.incantation.caracteristique])
  const pb = bonusMaitrise(niveauTotal(p))
  return { carac: c.incantation.caracteristique, mod, dd: 8 + mod + pb, attaque: mod + pb }
}

// Emplacements par niveau de sort : total d'après la table de classe, restants = total − dépensés.
export function emplacements(p: Personnage): { niveau: number; total: number; restants: number }[] {
  return progression(p).emplacements.map((total, i) => ({
    niveau: i + 1, total, restants: Math.max(0, total - (p.emplacementsDepenses[String(i + 1)] ?? 0)),
  }))
}

export function depenserEmplacement(p: Personnage, niveau: number): Personnage['emplacementsDepenses'] | null {
  const e = emplacements(p).find((x) => x.niveau === niveau)
  if (!e || e.restants === 0) return null
  return { ...p.emplacementsDepenses, [niveau]: (p.emplacementsDepenses[String(niveau)] ?? 0) + 1 }
}

// RM15 : les sorts « toujours préparés » (domaine, don) ne comptent pas dans la limite.
export function preparation(p: Personnage) {
  const limite = progression(p).prepares
  const prepares = p.sorts.filter((s) => s.prepare && !s.toujours && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  return { limite, prepares, depassement: prepares > limite }
}

// Dés d'un sort mineur selon le niveau du personnage (5, 11, 17).
export function desMineur(de: string, niveau: number): string {
  const [n, f] = de.split('d').map(Number)
  const palier = 1 + [5, 11, 17].filter((x) => niveau >= x).length
  return `${n * palier}d${f}`
}

// Dés en plus par niveau d'emplacement, lus dans « Emplacement de niveau supérieur ».
export function desNiveauSuperieur(s: Sort): string | null {
  const m = s.niveauSuperieur?.match(/augmentent de (\d+d\d+) par niveau d’emplacement/)
  return m ? m[1] : null
}

function ajouterDes(de: string, plus: string | null, fois: number): string {
  if (!plus || fois <= 0) return de
  const [n, f] = de.split('d').map(Number)
  const [n2, f2] = plus.split('d').map(Number)
  return f === f2 ? `${n + n2 * fois}d${f}` : `${de} + ${n2 * fois}d${f2}`
}

export const aDiscipleDeLaVie = (p: Personnage) => p.niveaux.some((n) => n.sousClasse === 'domaine-de-la-vie')

export type Cout = 'action' | 'bonus' | 'reaction' | 'autre'
export function cout(incantationTexte: string): Cout {
  if (/^action Bonus/i.test(incantationTexte)) return 'bonus'
  if (/^action/i.test(incantationTexte)) return 'action'
  if (/^réaction/i.test(incantationTexte)) return 'reaction'
  return 'autre'
}

export type EffetSort = { degats?: string; typeDegats?: string; soins?: string }

// Dés et bonus d'un sort au niveau d'emplacement choisi (RM16 : Disciple de la Vie ajoute 2 + niveau d'emplacement).
export function effetSort(p: Personnage, s: Sort, niveauEmplacement = s.niveau): EffetSort {
  const { mod } = incantation(p)
  const ecart = niveauEmplacement - s.niveau
  const res: EffetSort = {}
  const fmt = (de: string, bonus: number) => (bonus ? `${de} + ${bonus}` : de)
  const d = s.calcul.degats
  if (d) {
    const de = s.niveau === 0 ? desMineur(d.de, niveauTotal(p)) : ajouterDes(d.de, desNiveauSuperieur(s), ecart)
    res.degats = fmt(de, d.modificateur ? mod : 0)
    res.typeDegats = d.type
  }
  const so = s.calcul.soins
  if (so) {
    const de = ajouterDes(so.de, desNiveauSuperieur(s), ecart)
    const disciple = aDiscipleDeLaVie(p) && niveauEmplacement > 0 ? 2 + niveauEmplacement : 0
    res.soins = fmt(de, (so.modificateur ? mod : 0) + disciple)
  }
  return res
}

// RM13 à RM16 : incantation, emplacements, préparation, sorts mineurs, Disciple de la Vie.
import { classes, colonne, sort as sortRef, sorts } from '../referentiel'
import type { Sort } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { bonusMaitrise, modificateur, niveauTotal, valeurs } from './caracteristiques'

const classePrincipale = (p: Personnage) => p.niveaux[0]
const progression = (p: Personnage) => {
  const n = classePrincipale(p)
  return classes[n.classe].progression[n.niveau - 1]
}
const preparesMax = (p: Personnage) => colonne(classePrincipale(p).classe, classePrincipale(p).niveau, 'sorts-prepares')

export function incantation(p: Personnage) {
  const carac = classes[classePrincipale(p).classe].incantation?.caracteristique ?? 'sag'
  const mod = modificateur(valeurs(p)[carac])
  const pb = bonusMaitrise(niveauTotal(p))
  return { carac, mod, dd: 8 + mod + pb, attaque: mod + pb }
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

// RM14 : les sorts « toujours préparés » (domaine, don) ne comptent pas dans la limite.
export function preparation(p: Personnage) {
  const limite = preparesMax(p)
  const prepares = p.sorts.filter((s) => s.prepare && !s.toujours && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  // Sorts de niveau 1+ toujours préparés (domaine, don) : hors limite, mais comptés dans l'affichage.
  const toujours = p.sorts.filter((s) => s.toujours && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  return { limite, prepares, depassement: prepares > limite, toujours, affiche: `${prepares + toujours}/${limite + toujours}` }
}

// Dés d'un sort mineur selon le niveau du personnage (5, 11, 17).
export function desMineur(de: string, niveau: number): string {
  const [n, f] = de.split('d').map(Number)
  const palier = 1 + [5, 11, 17].filter((x) => niveau >= x).length
  return `${n * palier}d${f}`
}

// Dés en plus par niveau d'emplacement, lus dans « Emplacement de niveau supérieur ».
export function desNiveauSuperieur(s: Sort): string | null {
  return s.calcul.parNiveau ?? null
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

export type ResultatPreparation = { ok: true; perso: Personnage } | { ok: false; raison: string }

// RM14 : préparer ou retirer un sort de classe. Seulement après un repos long, dans la limite de la table.
export function basculerPreparation(p: Personnage, id: string): ResultatPreparation {
  const s = sortRef(id)
  if (!s || s.niveau === 0) return { ok: false, raison: 'Les sorts mineurs sont toujours prêts.' }
  const existant = p.sorts.find((x) => x.ref === id)
  if (existant?.toujours) return { ok: false, raison: 'Ce sort est toujours préparé : il vient de ton domaine ou d’un don.' }
  if (!p.preparationOuverte) return { ok: false, raison: 'Tu pourras changer tes sorts préparés après ton prochain repos long.' }
  if (existant?.prepare) return { ok: true, perso: { ...p, sorts: p.sorts.filter((x) => x.ref !== id) } }
  const { limite, prepares } = preparation(p)
  if (prepares >= limite) return { ok: false, raison: `Tu as déjà ${prepares} sorts préparés sur ${limite} : retires-en un d’abord.` }
  return { ok: true, perso: { ...p, sorts: [...p.sorts.filter((x) => x.ref !== id), { ref: id, prepare: true, source: 'classe', toujours: false }] } }
}

export const estPrepare = (p: Personnage, id: string) => p.sorts.some((x) => x.ref === id && x.prepare)

// Sorts de la liste de classe accessibles : jusqu'au plus haut niveau d'emplacement.
export function sortsDeClasse(p: Personnage): Sort[] {
  const nom = classes[classePrincipale(p).classe].nom
  const max = emplacements(p).length
  return sorts.filter((s) => s.classes.includes(nom) && s.niveau >= 1 && s.niveau <= max)
}

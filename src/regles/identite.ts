// Libellés d'identité calculés depuis le référentiel (plus de « Clerc · Humain » écrit en dur).
import { NOMS_CLASSES, classes, especes, historiques, sousClasses } from '../referentiel'
import type { Personnage } from '../donnees/personnage'

export const libelleClasses = (p: Personnage) => p.niveaux.map((n) => `${classes[n.classe]?.nom ?? NOMS_CLASSES[n.classe] ?? n.classe} ${n.niveau}`).join(' / ')
export const libelleEspece = (p: Personnage) => especes[p.origine.espece]?.nom ?? p.origine.espece
export const libelleHistorique = (p: Personnage) => historiques[p.origine.historique]?.nom ?? p.origine.historique
export const libelleSousClasses = (p: Personnage) => p.niveaux.flatMap((n) => (n.sousClasse ? [sousClasses[n.sousClasse]?.nom ?? n.sousClasse] : []))

// « Clerc 3 · Humain · Domaine de la Vie »
export const resume = (p: Personnage) => [libelleClasses(p), libelleEspece(p), ...libelleSousClasses(p)].join(' · ')

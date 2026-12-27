// Lot 9 : multiclassage (RM40, RM69). Quelles classes on peut prendre à la montée de niveau, et pourquoi pas les autres ;
// ce qu'une nouvelle classe donne (maîtrises réduites du SRD 5.2.1).
import { classes, NOMS_CLASSES } from '../referentiel'
import type { Carac } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { NOM_CARAC, valeurs } from './caracteristiques'

export const PREREQUIS_MULTICLASSE = 13

// RM69 : 13 dans la caractéristique principale. « et » (moine, paladin, rôdeur) : toutes ; « ou » (guerrier) : une seule suffit.
// Renvoie ce qui manque pour une classe (null si rien).
function manqueClasse(v: Record<Carac, number>, classe: string): string | null {
  const c = classes[classe]
  if (!c) return null
  const cs = c.caracteristiquePrincipale
  const ok = c.principaleAuChoix ? cs.some((x) => v[x] >= PREREQUIS_MULTICLASSE) : cs.every((x) => v[x] >= PREREQUIS_MULTICLASSE)
  if (ok) return null
  const lien = c.principaleAuChoix ? ' ou en ' : ' et en '
  const basses = cs.filter((x) => v[x] < PREREQUIS_MULTICLASSE).map((x) => `${v[x]} en ${NOM_CARAC[x]}`)
  return `il faut ${PREREQUIS_MULTICLASSE} en ${cs.map((x) => NOM_CARAC[x]).join(lien)} (${c.nom}) : tu as ${basses.join(' et ')}`
}

export type ClassePossible = { classe: string; nom: string; niveau: number; actuelle: boolean; possible: boolean; raison?: string }

// Les classes de la montée de niveau : celles du personnage d'abord (dans l'ordre), puis les autres par ordre alphabétique.
// Prendre une nouvelle classe demande 13 dans la caractéristique principale de la nouvelle ET de chaque classe actuelle.
export function classesPourMontee(p: Personnage): ClassePossible[] {
  const v = valeurs(p)
  const actuelles = p.niveaux.map((n) => ({
    classe: n.classe, nom: classes[n.classe]?.nom ?? NOMS_CLASSES[n.classe] ?? n.classe, niveau: n.niveau, actuelle: true,
    possible: n.niveau < 20, ...(n.niveau >= 20 ? { raison: 'niveau 20 atteint' } : {}),
  }))
  const manqueActuelles = p.niveaux.map((n) => manqueClasse(v, n.classe)).find((x) => x)
  const autres = Object.keys(classes).filter((id) => !p.niveaux.some((n) => n.classe === id))
    .map((id) => {
      const raison = manqueClasse(v, id) ?? manqueActuelles ?? null
      return { classe: id, nom: classes[id].nom, niveau: 0, actuelle: false, possible: !raison, ...(raison ? { raison: raison[0].toUpperCase() + raison.slice(1) + '.' } : {}) }
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return [...actuelles, ...autres]
}
// L'étape « Classe » n'apparaît que s'il y a vraiment un choix (point ouvert 6 de l'analyse).
export const choixDeClasse = (p: Personnage) => classesPourMontee(p).filter((x) => x.possible).length > 1

const NOMS_ARMES: Record<string, string> = { guerre: 'armes de guerre', courantes: 'armes courantes' }
const NOMS_ARMURES: Record<string, string> = { legere: 'armures légères', intermediaire: 'armures intermédiaires', lourde: 'armures lourdes', bouclier: 'boucliers' }
const NOMS_OUTILS: Record<string, string> = { 'instrument-de-musique': 'un instrument de musique', 'outils-de-voleur': 'outils de voleur' }

// Ce qu'une nouvelle classe donne en multiclassage, en clair (« Armes de guerre, armures légères… »).
export function gainsMulticlasse(classe: string): string[] {
  const c = classes[classe]
  if (!c) return []
  const m = c.multiclassage ?? { armes: [], armures: [], outils: [] }
  const res = [`Dé de vie d${c.deDeVie}`]
  const equipement = [...m.armes.map((x) => NOMS_ARMES[x] ?? x), ...m.armures.map((x) => NOMS_ARMURES[x] ?? x), ...m.outils.map((x) => NOMS_OUTILS[x] ?? x)]
  if (equipement.length) res.push(equipement.join(', ').replace(/^./, (x) => x.toUpperCase()))
  if (m.competences) res.push(`${m.competences} compétence${m.competences > 1 ? 's' : ''} de ${c.nom.toLowerCase()} au choix`)
  res.push('Aptitudes de niveau 1, sans jet de sauvegarde en plus')
  return res
}

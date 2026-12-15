// Lot 4 : ce dont l'en-tête et Mes personnages ont besoin dès le démarrage (seuils d'XP, copies 30 jours).
// Le calcul de la montée (montee.ts) n'est chargé qu'avec l'assistant.
import type { Personnage } from '../donnees/personnage'
import type { CopieNiveau } from '../donnees/depot'
import { niveauTotal } from './caracteristiques'
export type { CopieNiveau }

// RM5 : seuils d'XP des niveaux 1 à 20 (SRD 5.2.1, table de progression des personnages).
export const SEUILS_XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000]
export const seuilXp = (niveau: number) => SEUILS_XP[Math.min(20, Math.max(1, niveau)) - 1]
export const niveauSelonXp = (xp: number) => SEUILS_XP.filter((s) => xp >= s).length

// La montée n'est jamais automatique : elle est proposée (pastille or) quand l'XP atteint le seuil ;
// en progression par jalons, c'est le MJ qui décide, le bouton est toujours là.
export function peutMonter(p: Personnage): boolean {
  const n = niveauTotal(p)
  if (n >= 20) return false
  return p.progression === 'jalons' || p.xp >= seuilXp(n + 1)
}
export const monteeProposee = (p: Personnage) => p.progression === 'xp' && peutMonter(p)

// ---------- RM35 : copies gardées 30 jours pour annuler une montée ----------
export const DUREE_COPIE_JOURS = 30
export const copieDe = (p: Personnage, maintenant = new Date().toISOString()): CopieNiveau =>
  ({ id: `c_${p.id}_${niveauTotal(p) + 1}_${maintenant}`, personnage: p.id, niveau: niveauTotal(p) + 1, fiche: p, creeLe: maintenant })
export const joursRestants = (c: CopieNiveau, maintenant = new Date()) =>
  Math.max(0, DUREE_COPIE_JOURS - Math.floor((maintenant.getTime() - new Date(c.creeLe).getTime()) / 86_400_000))
export const copieValide = (c: CopieNiveau, maintenant = new Date()) => joursRestants(c, maintenant) > 0

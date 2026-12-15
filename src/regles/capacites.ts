// Textes courts des capacités à utilisations limitées (carte Ressources de Combat).
import type { Personnage } from '../donnees/personnage'
import type { Ressource } from './effets'
import { secondSouffle } from './repos'

// Ce que la capacité fait, en chiffres : version courte (ligne de Combat) et complète (feuille).
export const RAPPEL: Record<string, (p: Personnage) => { court: string; long: string }> = {
  'second-souffle': (p) => ({ court: `Action bonus · ${secondSouffle(p)} PV`, long: `Action bonus : tu récupères ${secondSouffle(p)} PV.` }),
  fougue: () => ({ court: 'Une action de plus à ton tour', long: 'À ton tour, une action de plus (pas une action de Magie).' }),
  'connaissance-de-la-pierre': () => ({ court: 'Action bonus · vibrations sur 18 m', long: 'Action bonus : pendant 10 minutes, tu perçois les vibrations sur 18 m, si toi et ce que tu perçois êtes sur ou dans la pierre.' }),
}
export const rappelCapacite = (p: Personnage, r: Ressource) => RAPPEL[r.id]?.(p).court

export const rechargeTexte = (r: Ressource) =>
  r.recharge === 'repos-court' ? 'Tout revient au repos court' : r.reposCourt ? `+${r.reposCourt} au repos court, tout au repos long` : 'Tout revient au repos long'

// Textes courts des capacités à utilisations limitées (carte Ressources de Combat).
import type { Personnage } from '../donnees/personnage'
import type { Ressource } from './effets'
import { secondSouffle } from './repos'
import { colonne } from '../referentiel'
import { niveauDeClasse } from './effets'
import { maitriseDe, modificateur, valeurs } from './caracteristiques'

// Ce que la capacité fait, en chiffres : version courte (ligne de Combat) et complète (feuille).
export const RAPPEL: Record<string, (p: Personnage) => { court: string; long: string }> = {
  'second-souffle': (p) => ({ court: `Action bonus · ${secondSouffle(p)} PV`, long: `Action bonus : tu récupères ${secondSouffle(p)} PV.` }),
  fougue: () => ({ court: 'Une action de plus à ton tour', long: 'À ton tour, une action de plus (pas une action de Magie).' }),
  rage: (p) => {
    const n = colonne('barbare', niveauDeClasse(p, 'barbare'), 'degats-de-rage')
    return {
      court: `Action bonus · +${n} dégâts (Force)`,
      long: `Action bonus, sans armure lourde. En rage : +${n} aux dégâts des attaques qui utilisent la Force, résistance aux dégâts contondants, perforants et tranchants, Avantage aux tests et jets de sauvegarde de Force. Ni sorts ni concentration. La rage dure jusqu’à la fin de ton prochain tour ; tu la prolonges en attaquant, en forçant une sauvegarde ou par une action bonus, 10 minutes au plus.`,
    }
  },
  'credo-du-moine': (p) => {
    const dd = 8 + modificateur(valeurs(p).sag) + maitriseDe(p)
    return { court: `DD ${dd}`, long: `DD de sauvegarde de tes techniques : ${dd} (8 + Sagesse + maîtrise). Déluge de coups, Patience défensive, Porté par le vent, puis les techniques des niveaux suivants.` }
  },
  // Lot 8a.
  'inspiration-bardique': (p) => {
    const de = colonne('barde', niveauDeClasse(p, 'barde'), 'de-bardique')
    return { court: `Action bonus · d${de}`, long: `Action bonus : une créature qui te voit ou t’entend dans un rayon de 18 m reçoit un d${de}. Dans l’heure, quand elle rate un test d20, elle peut le lancer et l’ajouter.` }
  },
  'imposition-des-mains': () => ({ court: 'Action bonus · soins puisés dans la réserve', long: 'Action bonus : tu touches une créature (ou toi-même) et tu puises dans la réserve pour lui rendre autant de PV. Tu peux aussi dépenser 5 points pour la débarrasser de l’état Empoisonné.' }),
  'forme-sauvage': () => ({ court: 'Action bonus · forme de Bête', long: 'Action bonus : tu prends la forme d’une Bête que tu connais, pour la moitié de ton niveau de druide en heures. Tu en reprends une au repos court, toutes au repos long.' }),
  'ennemi-jure': () => ({ court: 'Marque du chasseur sans emplacement', long: 'Tu lances Marque du chasseur sans dépenser d’emplacement de sort, autant de fois qu’indiqué.' }),
  // Lot 8b.
  'sorcellerie-innee': () => ({ court: 'Action bonus · DD +1, Avantage aux attaques de sort', long: 'Action bonus : pendant 1 minute, le DD de tes sorts d’ensorceleur augmente de 1 et tu as l’Avantage aux jets d’attaque de ces sorts. L’app ajoute le +1 au DD tant que le mode est actif.' }),
  'reserve-arcanique': () => ({ court: 'Métamagie ou emplacements', long: 'Tes points servent à la Métamagie, ou à créer un emplacement de sort (ou à en convertir un en points) ci-dessous. Tout revient au repos long.' }),
  'restauration-magique': (p) => {
    const n = Math.ceil(niveauDeClasse(p, 'magicien') / 2)
    return { court: `Repos court · ${n} niveau${n > 1 ? 'x' : ''} d’emplacements`, long: `Pendant un repos court, tu récupères des emplacements dépensés dont la somme des niveaux ne dépasse pas ${n} (aucun du niveau 6 ou plus).` }
  },
  'rouerie-magique': () => ({ court: '1 minute · emplacements de pacte', long: 'Un rite d’une minute : tu récupères des emplacements de pacte dépensés, jusqu’à la moitié de ton maximum (arrondie au supérieur).' }),
  'connaissance-de-la-pierre': () => ({ court: 'Action bonus · vibrations sur 18 m', long: 'Action bonus : pendant 10 minutes, tu perçois les vibrations sur 18 m, si toi et ce que tu perçois êtes sur ou dans la pierre.' }),
}
export const rappelCapacite = (p: Personnage, r: Ressource) => RAPPEL[r.id]?.(p).court

export const rechargeTexte = (r: Ressource) =>
  r.recharge === 'repos-court' ? 'Tout revient au repos court' : r.reposCourt ? `+${r.reposCourt} au repos court, tout au repos long` : 'Tout revient au repos long'

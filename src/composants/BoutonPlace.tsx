// Retour JeanPhi du 2026-12-19 : un objet s'équipe d'une main (icône 2) et se range d'une besace (icône C).
// Une arme équipée est aussi épinglée sur l'écran Combat ; rangée, elle le quitte (rangerObjet).
import { Icone } from './Icone'
import { useModifier } from '../etat/magasin'
import { rangerObjet } from '../regles/combat'

export function BoutonPlace({ id, nom, place, apres }: { id: string; nom: string; place: 'equipe' | 'sac'; apres?: (place: 'equipe' | 'sac') => void }) {
  const modifier = useModifier()
  const equipe = place === 'equipe'
  const vers = equipe ? 'sac' : 'equipe'
  return (
    <button className="bascule-nu" aria-label={equipe ? `Ranger ${nom} dans le sac` : `Équiper ${nom}`} title={equipe ? 'Ranger dans le sac' : 'Équiper'}
      onClick={() => { modifier((q) => rangerObjet(q, id, vers)); apres?.(vers) }}>
      <Icone nom={equipe ? 'besace' : 'main'} />
    </button>
  )
}

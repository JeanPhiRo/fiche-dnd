import { Bascule } from '../composants/ui'
import { useModifier, usePerso } from '../etat/magasin'
import { basculerEpingle } from '../regles/combat'

// RM24 : épingle d'une ligne (sort préparé, arme équipée) pour la garder sur l'écran Combat.
export function Epingle({ id, nom }: { id: string; nom: string }) {
  const p = usePerso()
  const modifier = useModifier()
  const actif = p.favoris.epingles.includes(id)
  return (
    <Bascule nu actif={actif} icone="epingle" libelleActif={`Désépingler ${nom} de l’écran Combat`} libelleInactif={`Épingler ${nom} sur l’écran Combat`}
      onClick={() => modifier((q) => basculerEpingle(q, id))} />
  )
}

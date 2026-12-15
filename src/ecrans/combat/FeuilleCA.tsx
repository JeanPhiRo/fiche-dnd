// Feuille d'info Classe d'armure (RM5).
import { Calcul, Feuille, type Fermer } from '../../composants/ui'
import { usePerso } from '../../etat/magasin'
import { classeArmure } from '../../regles/defense'
import { ModifierValeur } from '../../composants/ModifierValeur'

export function FeuilleCA({ onFermer }: Fermer) {
  const p = usePerso()
  const ca = classeArmure(p)
  return (
    <Feuille titre="Classe d’armure" sousTitre="Le chiffre qu’un ennemi doit atteindre pour te toucher." onFermer={onFermer}>
      <Calcul lignes={ca.lignes.map((l) => ({ libelle: l.libelle, valeur: String(l.valeur) }))} total={{ libelle: 'CA', valeur: String(ca.total) }} />
      <p className="doux">Elle se met à jour quand tu équipes ou retires une armure ou un bouclier dans le Sac.</p>
      <ModifierValeur cle="ca" libelle="Classe d’armure" lire={(q) => classeArmure(q).total} min={0} max={40} />
    </Feuille>
  )
}

// Feuille d'info Initiative.
import { Calcul, Feuille, type Fermer } from '../../composants/ui'
import { JetD20 } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import { modificateur, signe, valeurs } from '../../regles/caracteristiques'
import { initiative } from '../../regles/defense'
import { ModifierValeur } from '../../composants/ModifierValeur'

export function FeuilleInitiative({ onFermer }: Fermer) {
  const p = usePerso()
  const ini = initiative(p)
  const dex = modificateur(valeurs(p).dex)
  return (
    <Feuille titre="Initiative" sousTitre="Ton rang dans l’ordre du combat." onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Dextérité', valeur: signe(dex) }, ...(ini.vigilant ? [{ libelle: 'Vigilant (bonus de maîtrise)', valeur: signe(ini.total - dex) }] : []), ...(ini.toucheATout ? [{ libelle: 'Touche-à-tout', valeur: signe(ini.toucheATout) }] : [])]}
        total={{ libelle: 'Initiative', valeur: signe(ini.total) }} />
      <JetD20 libelle="Initiative" bonus={ini.total} jet="initiative" />
      <ModifierValeur cle="initiative" libelle="Initiative" lire={(q) => initiative(q).total} min={-10} max={30} format={signe} />
    </Feuille>
  )
}

// Feuille d'info Vitesse, en distances réelles.
import { Calcul, Feuille, type Fermer } from '../../composants/ui'
import { usePerso } from '../../etat/magasin'
import { especes } from '../../referentiel'
import { libelleEspece } from '../../regles/identite'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { formatKg, formatMetres, poids, vitesse } from '../../regles/inventaire'

export function FeuilleVitesse({ onFermer }: Fermer) {
  const p = usePerso()
  const v = vitesse(p)
  const w = poids(p)
  return (
    <Feuille titre="Vitesse" sousTitre="La distance que tu parcours à ton tour." onFermer={onFermer}>
      <Calcul lignes={[{ libelle: libelleEspece(p), valeur: formatMetres(especes[p.origine.espece]?.vitesse ?? 9) }, ...v.raisons.map((r) => ({ libelle: r, valeur: '' }))]} total={{ libelle: 'Vitesse', valeur: formatMetres(v.metres) }} />
      <p className="doux">Sur une carte quadrillée, 1 case = 1,50 m : {Math.floor(v.metres / 1.5)} cases. Charge : {formatKg(w.total)} sur {formatKg(w.capacite)}.</p>
      <ModifierValeur cle="vitesse" libelle="Vitesse" lire={(q) => vitesse(q).metres} min={0} max={60} pas={1.5} format={formatMetres}
        formatDelta={(n) => `${n >= 0 ? '+' : '−'}${formatMetres(Math.abs(n))}`} />
    </Feuille>
  )
}

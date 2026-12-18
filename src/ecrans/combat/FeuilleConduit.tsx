// Feuille Conduit divin : options, DD et utilisations.
import { useState } from 'react'
import { Bouton, Feuille, Pastilles, type Fermer } from '../../composants/ui'
import { JetDes } from '../../composants/Lanceur'
import { basculerRegle, TexteRegle } from '../../composants/TexteRegle'
import { useModifier, usePerso } from '../../etat/magasin'
import { conduitDivin, optionsConduit } from '../../regles/repos'
import { incantation } from '../../regles/sorts'
import { useAnnuler } from './FeuilleCapacite'

export function FeuilleConduit({ onFermer }: Fermer) {
  const p = usePerso()
  const modifier = useModifier()
  const cd = conduitDivin(p)
  const inc = incantation(p)
  const [utilise, setUtilise] = useState<string | null>(null)
  const [lire, setLire] = useState<string | null>(null)
  const a = useAnnuler()
  const changer = (restants: number) => modifier((q) => ({ ...q, ressources: { ...q.ressources, 'conduit-divin': cd.total - restants } }))
  return (
    <Feuille titre="Conduit divin" sousTitre={`${cd.restants} sur ${cd.total} · +1 au repos court, tout au repos long`} onFermer={onFermer}>
      <div className="champ-ligne"><span className="etiquette">Charges</span><Pastilles libelle="Conduit divin" total={cd.total} restants={cd.restants} /></div>
      {/* Retour JeanPhi du 2026-12-18 : la consigne en haut, sous les charges. */}
      <p className="doux">Tu choisis l’effet à chaque utilisation. « Utiliser » dépense une charge.{cd.restants === 0 ? ' Plus de charge : repos court ou long.' : ''}</p>
      {optionsConduit(p, inc.dd, inc.mod).map((o) => (
        <div key={o.id} className="option-conduit">
          <div className="option-tete">
            <span><b>{o.nom}</b><small>{o.sous}</small></span>
            <Bouton variante={utilise === o.id ? 'discret' : 'contour'} desactive={cd.restants === 0 && utilise !== o.id}
              onClick={() => { if (utilise !== o.id) { a.retenir(p); changer(cd.restants - 1); setUtilise(o.id) } }}>{utilise === o.id ? 'Utilisé' : 'Utiliser'}</Bouton>
          </div>
          <p>{o.resume}</p>
          {utilise === o.id && a.possible && <p className="resultat-usage">Une charge dépensée. <button className="lien" onClick={() => { a.annuler(); setUtilise(null) }}>Annuler</button></p>}
          {utilise === o.id && o.des && <JetDes nom={o.nom} formule={o.des} libelle="Soins ou dégâts" />}
          <button className="lien" onClick={(e) => basculerRegle(e.currentTarget, lire !== o.id, () => setLire(lire === o.id ? null : o.id))}>{lire === o.id ? 'Masquer la règle' : 'Lire la règle'}</button>
          {lire === o.id && <TexteRegle regle={o.regle} />}
        </div>
      ))}
    </Feuille>
  )
}

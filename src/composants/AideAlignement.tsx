// Alignements : texte du SRD 5.2.1 (descriptions-creation.json), celui choisi en évidence, les neuf à la demande.
// Partagé par la création et Notes et bio (retour JeanPhi du 2026-12-19).
import { useState } from 'react'
import DESCRIPTIONS from '../../referentiel/textes/descriptions-creation.json'
import { garderEnPlace } from './defilement'
import { ALIGNEMENTS } from '../regles/journal'

export function AideAlignement({ choisi }: { choisi: string }) {
  const [tous, setTous] = useState(false)
  const textes = DESCRIPTIONS.alignements as Record<string, string>
  return (
    <div className="aide-alignement">
      <p className="doux">{DESCRIPTIONS.alignementsIntro}</p>
      {choisi && textes[choisi] && (
        <div className="apercu-choix"><b>{choisi}</b><div className="texte-regle">{textes[choisi]}</div></div>
      )}
      <button className="lien" onClick={(e) => garderEnPlace(e.currentTarget, false, () => setTous(!tous))}>{tous ? 'Masquer les neuf alignements' : 'Voir les neuf alignements'}</button>
      {tous && (
        <dl className="liste-alignements">
          {ALIGNEMENTS.map((a) => <div key={a}><dt>{a}</dt><dd>{textes[a]}</dd></div>)}
        </dl>
      )}
    </div>
  )
}

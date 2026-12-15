// Texte d'une règle du SRD, chargé à la demande (les textes ne sont pas dans le démarrage de l'app).
import { useEffect, useState } from 'react'
import { chargerTextes, extraitRegle, texteCharge, type FamilleTextes, type Regle } from '../referentiel'
import { Carte, Ligne } from './ui'

export function useTexte(famille: FamilleTextes, cle: string) {
  const [texte, setTexte] = useState(() => texteCharge(famille, cle))
  useEffect(() => {
    let actif = true
    chargerTextes(famille).then((t) => { if (actif) setTexte(t[cle]) })
    return () => { actif = false }
  }, [famille, cle])
  return texte
}

export function TexteRegle({ famille = 'classes', regle }: { famille?: FamilleTextes; regle: Regle }) {
  const t = useTexte(famille, regle.cle)
  return <div className="texte-regle">{t === undefined ? <span className="doux">Chargement…</span> : extraitRegle(t, regle)}</div>
}

// Lot 5 : une carte de règles à lire une par une (traits d'espèce, aptitudes), texte du SRD à la demande.
export function ReglesALire({ titre, regles }: { titre: string; regles: { nom: string; famille: FamilleTextes; cle: string }[] }) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  return (
    <Carte titre={titre}>
      {regles.map((r) => (
        <div key={r.cle}>
          <Ligne titre={r.nom} sous={ouverte === r.cle ? 'Masquer la règle' : 'Lire la règle'} onClick={() => setOuverte(ouverte === r.cle ? null : r.cle)} />
          {ouverte === r.cle && <TexteRegle famille={r.famille} regle={{ cle: r.cle }} />}
        </div>
      ))}
    </Carte>
  )
}

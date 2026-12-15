// Texte d'une règle du SRD, chargé à la demande (les textes ne sont pas dans le démarrage de l'app).
import { useEffect, useState } from 'react'
import { chargerTextes, extraitRegle, texteCharge, type FamilleTextes, type Regle } from '../referentiel'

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

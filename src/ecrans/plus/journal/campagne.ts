// La campagne du personnage ouvert : lue de la base, créée au premier usage (« Ma campagne », reco validée au lot 6).
import { useEffect, useState } from 'react'
import { depot, useModifier, usePerso } from '../../../etat/magasin'
import { nouvelleCampagne, type Campagne } from '../../../regles/journal'

export function useCampagne() {
  const p = usePerso()
  const modifier = useModifier()
  const [c, setC] = useState<Campagne | null | undefined>(undefined)
  useEffect(() => {
    let actif = true
    void depot.campagne(p.campagne).then((x) => { if (actif) setC(x) })
    return () => { actif = false }
  }, [p.campagne])
  const changer = (f: (c: Campagne) => Campagne) => {
    const base = c ?? nouvelleCampagne()
    const apres = f(base)
    setC(apres)
    void depot.enregistrerCampagne(apres)
    if (p.campagne !== apres.id) modifier((q) => ({ ...q, campagne: apres.id }))
  }
  return { campagne: c, charge: c !== undefined, changer }
}

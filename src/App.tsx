import { lazy, Suspense, useEffect, useState } from 'react'
import { BarreOnglets, type Onglet } from './composants/BarreOnglets'
import { useMagasin } from './etat/magasin'
import { Combat } from './ecrans/combat/Combat'
import { Fiche } from './ecrans/fiche/Fiche'
import { Plus, type SousPlus } from './ecrans/plus/Plus'
import { Sac } from './ecrans/sac/Sac'
import { Sorts } from './ecrans/sorts/Sorts'
import './App.css'

// Page cachée du design system, chargée seulement si on ouvre …/#composants.
const Composants = lazy(() => import('./ecrans/composants/Composants'))
// Page cachée du référentiel SRD (…/#referentiel), pour vérifier l'extraction.
const Referentiel = lazy(() => import('./ecrans/referentiel/Referentiel'))
const useAncre = () => {
  const [h, setH] = useState(location.hash)
  useEffect(() => { const f = () => setH(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}

export function App() {
  const { pret, personnage, parametres, erreur, charger } = useMagasin()
  const [onglet, setOnglet] = useState<Onglet>('combat')
  const [sousPlus, setSousPlus] = useState<SousPlus>('menu')

  useEffect(() => { void charger() }, [charger])
  useEffect(() => {
    const r = document.documentElement
    if (parametres.theme === 'systeme') delete r.dataset.theme
    else r.dataset.theme = parametres.theme
  }, [parametres.theme])
  useEffect(() => { window.scrollTo(0, 0) }, [onglet, sousPlus])
  const ancre = useAncre()

  if (!pret) return <div className="chargement" aria-busy="true">Fiche D&amp;D</div>
  if (!personnage) return <div className="chargement">Aucun personnage.</div>

  if (ancre === '#composants') return <Suspense fallback={<div className="chargement">Composants…</div>}><Composants /></Suspense>
  if (ancre === '#referentiel') return <Suspense fallback={<div className="chargement">Référentiel…</div>}><Referentiel /></Suspense>

  const changer = (o: Onglet) => { setOnglet(o); if (o === 'plus') setSousPlus('menu') }
  return (
    <div className="app">
      {__ESSAI__ && <p className="bandeau-essai">Version d'essai · données séparées de ton app</p>}
      {erreur && <p className="erreur-globale" role="alert">{erreur}</p>}
      {onglet === 'combat' && <Combat versSac={() => setOnglet('sac')} />}
      {onglet === 'fiche' && <Fiche />}
      {onglet === 'sorts' && <Sorts />}
      {onglet === 'sac' && <Sac />}
      {onglet === 'plus' && <Plus ecran={sousPlus} aller={setSousPlus} versCombat={() => setOnglet('combat')} />}
      <BarreOnglets actif={onglet} onChange={changer} />
    </div>
  )
}

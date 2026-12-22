import { lazy, Suspense, useEffect, useState } from 'react'
import { BarreOnglets, type Onglet } from './composants/BarreOnglets'
import { useMagasin } from './etat/magasin'
import { Combat } from './ecrans/combat/Combat'
import { Fiche } from './ecrans/fiche/Fiche'
import { VersBio } from './etat/navigation'
import type { SousPlus } from './ecrans/plus/Plus'
import { Sac } from './ecrans/sac/Sac'
import { Sorts } from './ecrans/sorts/Sorts'
import './App.css'

// Page cachée du design system, chargée seulement si on ouvre …/#composants.
const Composants = lazy(() => import('./ecrans/composants/Composants'))
// Page cachée du référentiel SRD (…/#referentiel), pour vérifier l'extraction.
const Referentiel = lazy(() => Promise.all([import('./ecrans/referentiel/Referentiel'), import('./referentiel').then((r) => r.chargerClasses())]).then(([m]) => m))
// L'onglet Plus (repos, personnages, réglages) est chargé à la première ouverture : il ne sert pas au premier écran.
// Capacités : onglet chargé à la première ouverture.
const Capacites = lazy(() => import('./ecrans/plus/capacites/Capacites'))
const Plus = lazy(() => import('./ecrans/plus/Plus').then((m) => ({ default: m.Plus })))
// Lot 4 : l'assistant de montée de niveau, chargé quand on l'ouvre.
// Lot 9 : la montée propose toutes les classes (multiclassage) : on les charge avec l'assistant.
const Montee = lazy(() => Promise.all([import('./ecrans/montee/Montee'), import('./referentiel').then((r) => r.chargerClasses())]).then(([m]) => m))
const useAncre = () => {
  const [h, setH] = useState(location.hash)
  useEffect(() => { const f = () => setH(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}

export function App() {
  const { pret, personnage, parametres, erreur, charger, montee } = useMagasin()
  const [onglet, setOnglet] = useState<Onglet>('combat')
  const [sousPlus, setSousPlus] = useState<SousPlus>('menu')

  useEffect(() => { void charger() }, [charger])
  useEffect(() => {
    const r = document.documentElement
    if (parametres.theme === 'systeme') delete r.dataset.theme
    else r.dataset.theme = parametres.theme
  }, [parametres.theme])
  useEffect(() => { window.scrollTo(0, 0) }, [onglet, sousPlus, montee])
  const ancre = useAncre()

  if (!pret) return <div className="chargement" aria-busy="true">Fiche D&amp;D</div>
  if (!personnage) return <div className="chargement">Aucun personnage.</div>

  if (ancre === '#composants') return <Suspense fallback={<div className="chargement">Composants…</div>}><Composants /></Suspense>
  if (ancre === '#referentiel') return <Suspense fallback={<div className="chargement">Référentiel…</div>}><Referentiel /></Suspense>

  if (montee) return (
    <div className="app">
      {__ESSAI__ && <p className="bandeau-essai">Version d'essai · données séparées de ton app</p>}
      <Suspense fallback={<div className="chargement">Montée de niveau…</div>}><Montee /></Suspense>
    </div>
  )

  const changer = (o: Onglet) => { setOnglet(o); if (o === 'plus') setSousPlus('menu') }
  const versBio = () => { setOnglet('plus'); setSousPlus('bio') }
  return (
    <VersBio.Provider value={versBio}>
    <div className="app">
      {__ESSAI__ && <p className="bandeau-essai">Version d'essai · données séparées de ton app</p>}
      {erreur && <p className="erreur-globale" role="alert">{erreur}</p>}
      {onglet === 'combat' && <Combat versSac={() => setOnglet('sac')} />}
      {onglet === 'fiche' && <Fiche />}
      {onglet === 'capacites' && <Suspense fallback={null}><Capacites /></Suspense>}
      {onglet === 'sorts' && <Sorts />}
      {onglet === 'sac' && <Sac />}
      {onglet === 'plus' && <Suspense fallback={null}><Plus ecran={sousPlus} aller={setSousPlus} versCombat={() => setOnglet('combat')} /></Suspense>}
      <BarreOnglets actif={onglet} onChange={changer} />
    </div>
    </VersBio.Provider>
  )
}

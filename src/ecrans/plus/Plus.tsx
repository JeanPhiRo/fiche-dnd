// Onglet Plus : le menu et ses sous-écrans.
import { Carte, Ligne } from '../../composants/ui'
import { EnTete } from '../../composants/EnTete'
import { Repos } from './repos/Repos'
import { Personnages } from './personnages/Personnages'
import { Reglages } from './reglages/Reglages'
import { lazy, Suspense } from 'react'
const Capacites = lazy(() => import('./capacites/Capacites'))
const Creation = lazy(() => import('../creation/Creation').then((m) => ({ default: m.Creation })))

export type SousPlus = 'menu' | 'repos' | 'persos' | 'reglages' | 'creation' | 'capacites'

export function Plus({ ecran, aller, versCombat }: { ecran: SousPlus; aller: (e: SousPlus) => void; versCombat: () => void }) {
  if (ecran === 'creation') return <Suspense fallback={null}><Creation retour={() => aller('persos')} versCombat={() => { aller('menu'); versCombat() }} /></Suspense>
  if (ecran === 'capacites') return <Suspense fallback={null}><Capacites retour={() => aller('menu')} /></Suspense>
  if (ecran === 'repos') return <Repos retour={() => aller('menu')} />
  if (ecran === 'persos') return <Personnages retour={() => aller('menu')} creer={() => aller('creation')} />
  if (ecran === 'reglages') return <Reglages retour={() => aller('menu')} />
  return (
    <>
      <EnTete />
      <main className="contenu pile">
        <Carte>
          <Ligne icone="etoile" titre="Capacités" sous="Aptitudes, traits, dons et maîtrises, avec leur règle" onClick={() => aller('capacites')} />
          <Ligne icone="lune" titre="Repos" sous="Court ou long, avec ce que tu récupères" onClick={() => aller('repos')} />
          <Ligne icone="personnes" titre="Mes personnages" sous="Changer de fiche, exporter, importer" onClick={() => aller('persos')} />
          <Ligne icone="reglages" titre="Réglages" sous="Apparence, sauvegarde, à propos" onClick={() => aller('reglages')} />
        </Carte>
        <p className="doux centre">Notes, journal et lanceur libre arriveront avec la version complète.</p>
      </main>
    </>
  )
}

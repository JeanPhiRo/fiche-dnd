// Onglet Plus : le menu et ses sous-écrans.
import { Carte, Ligne } from '../../composants/ui'
import { EnTete } from '../../composants/EnTete'
import { Repos } from './repos/Repos'
import { Personnages } from './personnages/Personnages'
import { Reglages } from './reglages/Reglages'
import { lazy, Suspense } from 'react'
const Capacites = lazy(() => import('./capacites/Capacites'))
const Journal = lazy(() => import('./journal/Journal'))
const Compagnons = lazy(() => import('./journal/Compagnons'))
const Bio = lazy(() => import('./journal/Bio'))
const MesContenus = lazy(() => import('./contenus/MesContenus'))
// La création propose toutes les classes : on les charge avec l'assistant.
const Creation = lazy(() => Promise.all([import('../creation/Creation'), import('../../referentiel').then((r) => r.chargerClasses())]).then(([m]) => ({ default: m.Creation })))

export type SousPlus = 'menu' | 'repos' | 'persos' | 'reglages' | 'creation' | 'capacites' | 'journal' | 'compagnons' | 'bio' | 'contenus'

export function Plus({ ecran, aller, versCombat }: { ecran: SousPlus; aller: (e: SousPlus) => void; versCombat: () => void }) {
  if (ecran === 'creation') return <Suspense fallback={null}><Creation retour={() => aller('persos')} versCombat={() => { aller('menu'); versCombat() }} /></Suspense>
  if (ecran === 'capacites') return <Suspense fallback={null}><Capacites retour={() => aller('menu')} /></Suspense>
  if (ecran === 'journal') return <Suspense fallback={null}><Journal retour={() => aller('menu')} /></Suspense>
  if (ecran === 'compagnons') return <Suspense fallback={null}><Compagnons retour={() => aller('menu')} /></Suspense>
  if (ecran === 'bio') return <Suspense fallback={null}><Bio retour={() => aller('menu')} /></Suspense>
  if (ecran === 'contenus') return <Suspense fallback={null}><MesContenus retour={() => aller('menu')} /></Suspense>
  if (ecran === 'repos') return <Repos retour={() => aller('menu')} />
  if (ecran === 'persos') return <Personnages retour={() => aller('menu')} creer={() => aller('creation')} />
  if (ecran === 'reglages') return <Reglages retour={() => aller('menu')} versContenus={() => aller('contenus')} />
  return (
    <>
      <EnTete />
      <main className="contenu pile">
        <Carte>
          <Ligne icone="etoile" titre="Capacités" sous="Aptitudes, traits, dons et maîtrises, avec leur règle" onClick={() => aller('capacites')} />
          <Ligne icone="parchemin" titre="Journal" sous="Notes de séance, points clés et résumé de la campagne" onClick={() => aller('journal')} />
          <Ligne icone="personnes" titre="Compagnons" sous="Les autres personnages de ta table" onClick={() => aller('compagnons')} />
          <Ligne icone="livre" titre="Notes et bio" sous="Histoire, apparence, portrait" onClick={() => aller('bio')} />
          <Ligne icone="lune" titre="Repos" sous="Court ou long, avec ce que tu récupères" onClick={() => aller('repos')} />
          <Ligne icone="personnes" titre="Mes personnages" sous="Changer de fiche, exporter, importer" onClick={() => aller('persos')} />
          <Ligne icone="livre" titre="Mes contenus" sous="Packs de ton livre, historiques, espèces, sorts et dons créés par toi" onClick={() => aller('contenus')} />
          <Ligne icone="reglages" titre="Réglages" sous="Apparence, sauvegarde, à propos" onClick={() => aller('reglages')} />
        </Carte>
      </main>
    </>
  )
}

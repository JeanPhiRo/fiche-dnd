import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import { Feuille } from './ui'
import { JetD20 } from './Lanceur'
import { usePerso } from '../etat/magasin'
import { resume } from '../regles/identite'
import { monteeProposee } from '../regles/progression'
import { niveauTotal } from '../regles/caracteristiques'

const FeuilleXP = lazy(() => import('../ecrans/fiche/FeuilleXP'))

// Ouvre la feuille Expérience (niveau, XP, montée) depuis n'importe quel écran.
export function useFeuilleXP() {
  const [ouverte, setOuverte] = useState(false)
  const feuille = ouverte && <Suspense fallback={null}><FeuilleXP onFermer={() => setOuverte(false)} /></Suspense>
  return { ouvrir: () => setOuverte(true), feuille }
}

export function EnTete({ sous, droite }: { sous?: ReactNode; droite?: ReactNode }) {
  const p = usePerso()
  const [de, setDe] = useState(false)
  const xp = useFeuilleXP()
  // RM5 : la montée n'est jamais automatique ; une pastille or la signale quand l'XP atteint le seuil.
  const proposee = monteeProposee(p)
  return (
    <header className="entete">
      <button className="avatar" aria-label={proposee ? `Niveau ${niveauTotal(p) + 1} disponible` : 'Niveau et expérience'} onClick={xp.ouvrir}>
        {p.nom[0]}{proposee && <span className="pastille-montee" aria-hidden="true" />}
      </button>
      <div>
        <h1>{p.nom}{proposee && <button className="badge badge-or badge-montee" onClick={xp.ouvrir}>Niveau {niveauTotal(p) + 1}</button>}</h1>
        <p>{sous ?? resume(p)}</p>
      </div>
      {droite ?? <button className="rond" aria-label="Lancer un dé" onClick={() => setDe(true)}><Icone nom="d20" /></button>}
      {xp.feuille}
      {de && <Feuille titre="Lancer un d20" onFermer={() => setDe(false)}><JetD20 libelle="d20" bonus={0} /></Feuille>}
    </header>
  )
}

export function SousEcran({ titre, onRetour, children }: { titre: string; onRetour: () => void; children: ReactNode }) {
  return (
    <>
      <header className="entete">
        <button className="rond" aria-label="Retour" onClick={onRetour}><Icone nom="retour" /></button>
        <div><h1>{titre}</h1></div>
      </header>
      <main className="contenu">{children}</main>
    </>
  )
}

import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import { usePerso } from '../etat/magasin'
import { usePortrait } from './usePortrait'
import { libelleClasses, libelleEspece, libelleHistorique, libelleSousClasses } from '../regles/identite'
import { monteeProposee, seuilXp } from '../regles/progression'
import { niveauTotal } from '../regles/caracteristiques'

const nb = (n: number) => n.toLocaleString('fr-BE')
const FeuilleXP = lazy(() => import('../ecrans/fiche/FeuilleXP'))
const LanceurLibre = lazy(() => import('./LanceurLibre'))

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
  const niv = niveauTotal(p)
  const portrait = usePortrait(p.portrait)
  const texteXp = p.progression === 'jalons' ? 'Jalons' : `${nb(p.xp)}${niv < 20 ? ` / ${nb(seuilXp(niv + 1))}` : ''} XP`
  return (
    <header className="entete">
      <div className="avatar" aria-hidden="true">{portrait ? <img src={portrait} alt="" /> : p.nom[0]}</div>
      <div>
        <h1>{p.nom}</h1>
        <p>{sous ?? [libelleEspece(p), libelleHistorique(p)].join(' · ')}</p>
      </div>
      {/* Demande de JeanPhi (lot 4) : classe et niveau bien visibles, l'XP en dessous ; ouvre la feuille Expérience. */}
      <button className={`niveau-bloc${proposee ? ' proposee' : ''}`} onClick={xp.ouvrir}
        >
        <span className="niveau-classe">{libelleClasses(p)}</span>{' '}
        {/* Retour JeanPhi du 2026-12-18 : la sous-classe sous la classe et le niveau. */}
        {libelleSousClasses(p).length > 0 && <span className="niveau-sous-classe">{libelleSousClasses(p).join(' · ')}</span>}{' '}
        <span className="niveau-xp">{texteXp}</span>
        {proposee && <span className="sr-only">, niveau {niv + 1} disponible</span>}
        {proposee && <span className="pastille-montee" aria-hidden="true" />}
      </button>
      {droite ?? <button className="rond" aria-label="Lanceur de dés" onClick={() => setDe(true)}><Icone nom="d20" /></button>}
      {xp.feuille}
      {de && <Suspense fallback={null}><LanceurLibre onFermer={() => setDe(false)} /></Suspense>}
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

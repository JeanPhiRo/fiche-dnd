// Composants de structure du design system : AssistantEtapes, BarreAction, CarteAvantApres.
import type { ReactNode } from 'react'
import { Bouton } from './ui'
import './composants.css'

// « Étape 2 sur 5 : Origine · ensuite : Caractéristiques » ; récapitulatif = barre pleine.
export function AssistantEtapes({ etapes, actuelle, prefixe }: { etapes: string[]; actuelle: number | 'recap'; prefixe?: string }) {
  const recap = actuelle === 'recap'
  const i = recap ? etapes.length : actuelle
  const ensuite = recap ? null : etapes[i + 1] ?? 'Récapitulatif'
  const libelle = recap
    ? 'Récapitulatif · vérifie tout avant de valider'
    : `${prefixe ? `${prefixe} · étape` : 'Étape'} ${i + 1} sur ${etapes.length} : ${etapes[i]} · ensuite : ${ensuite}`
  return (
    <div className="assistant-etapes">
      <div className="assistant-segments" aria-hidden="true">
        {etapes.map((e, n) => <span key={e} className={recap || n <= i ? 'fait' : ''} />)}
      </div>
      <p>{libelle}</p>
    </div>
  )
}

export function BarreAction({ libelle, onClick, desactive, raison, onRetour, haut, extra }: {
  libelle: string; onClick: () => void; desactive?: boolean; raison?: string; onRetour?: () => void; haut?: boolean; extra?: ReactNode
}) {
  return (
    <div className={`barre-action${haut ? ' barre-action-haut' : ''}`}>
      {!haut && desactive && raison && <p className="doux">{raison}</p>}
      <div className="barre-action-boutons">
        {onRetour && <Bouton onClick={onRetour}>Retour</Bouton>}
        <Bouton variante="plein" large desactive={desactive} onClick={onClick}>{libelle}</Bouton>
        {extra}
      </div>
      {haut && desactive && raison && <p className="doux">{raison}</p>}
    </div>
  )
}

export function CarteAvantApres({ titre = 'Ce que ça change', lignes }: {
  titre?: string; lignes: { nom: string; aide?: ReactNode; avant: ReactNode; apres: ReactNode }[]
}) {
  return (
    <section className="carte avant-apres">
      <h2>{titre}</h2>
      {lignes.map((l) => (
        <div className="avant-apres-ligne" key={l.nom}>
          <span><b>{l.nom}</b>{l.aide && <small>{l.aide}</small>}</span>
          <span className="avant-apres-valeurs"><span className="avant">{l.avant}</span> → <span className="apres">{l.apres}</span></span>
        </div>
      ))}
    </section>
  )
}

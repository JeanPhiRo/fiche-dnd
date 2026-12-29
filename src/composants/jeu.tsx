// Composants de jeu du design system : JaugePV, LigneAttaque, TuileCaracteristique,
// MarqueurMaitrise, EtoileInspiration, PastillesSort, PuceEtat, PuceEffet, BadgeModifie.
import { useEffect, useRef, type ReactNode } from 'react'
import { annoncer } from './annonce'
import type { LigneAttaque as Ligne_ } from '../regles/combat'
import type { Mode } from '../regles/des'
import { Icone } from './Icone'
import { Ligne, Pastilles } from './ui'
import './composants.css'

export function JaugePV({ actuels, max, temporaires = 0, onClick }: { actuels: number; max: number; temporaires?: number; onClick?: () => void }) {
  const total = max + temporaires
  const avant = useRef(actuels)
  useEffect(() => { if (avant.current !== actuels) annoncer(`Points de vie : ${actuels} sur ${max}`); avant.current = actuels }, [actuels, max])
  return (
    <button className="pv" onClick={onClick}>
      <span className="pv-tete"><span className="etiquette">Points de vie</span>{' '}{temporaires > 0 && <span className="badge badge-arcane">+{temporaires} temporaires</span>}</span>{' '}
      <span className="pv-chiffres"><span className="chiffre-xl">{actuels}</span>{' '}<span className="chiffre-m doux">/ {max}</span></span>
      <span className="jauge">
        <span style={{ width: `${(Math.min(actuels, max) / total) * 100}%`, background: actuels <= max / 4 ? 'var(--danger)' : 'var(--soin)' }} />
        {temporaires > 0 && <span style={{ width: `${(temporaires / total) * 100}%`, background: 'var(--arcane)' }} />}
      </span>
    </button>
  )
}

const iconeLigne = (l: Ligne_) =>
  l.sort ? (l.badge === 'Soins' ? 'coeur' : l.typeDegats === 'radiants' || l.typeDegats === 'feu' ? 'flamme' : 'etincelle') : 'epee'

export function LigneAttaque({ l, onClick, mode }: { l: Ligne_; onClick: () => void; mode?: Mode }) {
  const dessous = l.degats ? `${l.degats}${l.sort && l.typeDegats ? ` ${l.typeDegats.replace(/s$/, '')}` : ''}` : l.badge === 'Soins' ? 'soins' : 'voir le sort'
  return (
    <Ligne icone={iconeLigne(l)} cout={l.cout} onClick={onClick}
      titre={<>{l.nom}<span className="badge">{l.badge}</span>{l.botte && <span className="badge badge-botte">{l.botte.nom}</span>}{mode === 'avantage' && <span className="badge badge-av">avantage</span>}{mode === 'desavantage' && <span className="badge badge-desav">désav.</span>}</>} sous={l.sous}
      droite={<><span className="chiffre-m">{l.annonce}</span><small>{dessous}</small></>} />
  )
}

export const LegendeCouts = () => (
  <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
)

export function TuileCaracteristique({ carac, mod, valeur, js, principale, onClick }: {
  carac: string; mod: string; valeur: number; js?: { bonus: string; maitrise: boolean }; principale?: boolean; onClick?: () => void
}) {
  return (
    <button className={`carac${principale ? ' carac-principale' : ''}`} onClick={onClick}>
      <span className="etiquette">{carac}</span>{' '}
      <span className="chiffre-l">{mod}</span>{' '}
      <span className="carac-valeur">{valeur}</span>{' '}
      {js && <span className="carac-js">{js.maitrise && <MarqueurMaitrise niveau="maitrise" />}JS {js.bonus}</span>}
    </button>
  )
}

export type NiveauMaitrise = 'aucune' | 'maitrise' | 'expertise'
const DIT = { aucune: 'non maîtrisée', maitrise: 'maîtrisée', expertise: 'expertise' }
export function MarqueurMaitrise({ niveau }: { niveau: NiveauMaitrise }) {
  return <span className={`marque${niveau === 'aucune' ? '' : ' plein'}${niveau === 'expertise' ? ' expertise' : ''}`} role="img" aria-label={DIT[niveau]} />
}

export function EtoileInspiration({ disponible, taille = 30 }: { disponible: boolean; taille?: number }) {
  return (
    <span className={`etoile${disponible ? ' pleine' : ''}`} role="img" aria-label={disponible ? 'Disponible' : 'Aucune'}>
      <Icone nom="etoile" taille={taille} />
    </span>
  )
}

// Lot 8b : emplacements de pacte (occultiste), tous du même niveau, rendus au repos court.
export function PastillesSort({ niveau, total, restants, pacte, onChange }: { niveau: number; total: number; restants: number; pacte?: boolean; onChange?: (r: number) => void }) {
  return (
    <div className="ressource">
      <span><b>{pacte ? `Emplacements de pacte (niv. ${niveau})` : `Emplacements niv. ${niveau}`}</b><small>{pacte ? 'Repos court' : 'Repos long'}</small></span>
      <Pastilles libelle={`Emplacements niveau ${niveau}`} total={total} restants={restants} couleur="arcane" onChange={onChange} />
    </div>
  )
}

export function PuceEtat({ libelle, concentration, mode, inclus, onClick }: { libelle: string; concentration?: boolean; mode?: boolean; inclus?: boolean; onClick?: () => void }) {
  return <button className={`puce ${concentration ? 'puce-arcane' : mode ? 'puce-or' : 'puce-danger'}${inclus ? ' puce-incluse' : ''}`} onClick={onClick} disabled={!onClick}>{libelle}</button>
}

export function PuceEffet({ libelle, onRetirer }: { libelle: string; onRetirer?: () => void }) {
  return (
    <span className="puce-effet">
      {libelle}
      {onRetirer && <button onClick={onRetirer} aria-label={`Retirer ${libelle}`}><Icone nom="fermer" taille={14} /></button>}
    </span>
  )
}

// Crayon or posé sur une tuile dont la valeur a été modifiée à la main (RM22, RM23).
export function BadgeModifie({ children }: { children: ReactNode }) {
  return (
    <span className="avec-badge-modifie">
      {children}
      <span className="badge-modifie" role="img" aria-label="modifiée à la main"><Icone nom="crayon" taille={12} /></span>
    </span>
  )
}

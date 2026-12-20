// Composants de formulaire du design system : Champ, ListeDeroulante, Interrupteur,
// PuceChoix, LienAjout, CarteOption. Prêts pour la création de personnage et Mes contenus.
import { useId, type ReactNode } from 'react'
import { Icone } from './Icone'
import { sourceDe } from '../referentiel'
import { garderEnPlace } from './defilement'
import './composants.css'

type Base = { libelle: string; aide?: ReactNode; erreur?: string }

export function Champ({ libelle, aide, erreur, valeur, onChange, unite, exemple, long, type = 'text' }: Base & {
  valeur: string; onChange: (v: string) => void; unite?: string; exemple?: string; long?: boolean; type?: 'text' | 'number'
}) {
  const id = useId()
  return (
    <div className={`champ${erreur ? ' champ-erreur' : ''}`}>
      <label htmlFor={id}>{libelle}</label>
      <div className="champ-boite">
        {long
          ? <textarea id={id} value={valeur} placeholder={exemple} onChange={(e) => onChange(e.target.value)} aria-invalid={!!erreur} />
          : <input id={id} type={type} inputMode={type === 'number' ? 'decimal' : undefined} value={valeur} placeholder={exemple} onChange={(e) => onChange(e.target.value)} aria-invalid={!!erreur} />}
        {unite && <span className="champ-unite">{unite}</span>}
      </div>
      {erreur ? <p className="champ-message" role="alert">{erreur}</p> : aide && <p className="champ-aide">{aide}</p>}
    </div>
  )
}

// Au-delà de 7 choix, la maquette prévoit une feuille avec recherche : ce sera fait avec la création (lot 3).
export function ListeDeroulante<T extends string>({ libelle, aide, erreur, valeur, onChange, options }: Base & {
  valeur: T | ''; onChange: (v: T) => void; options: { id: T; libelle: string }[]
}) {
  const id = useId()
  return (
    <div className={`champ${erreur ? ' champ-erreur' : ''}`}>
      <label htmlFor={id}>{libelle}</label>
      <div className="champ-boite">
        <select id={id} value={valeur} onChange={(e) => onChange(e.target.value as T)}>
          {valeur === '' && <option value="" disabled>Choisir…</option>}
          {options.map((o) => <option key={o.id} value={o.id}>{o.libelle}</option>)}
        </select>
        <span className="champ-chevron"><Icone nom="chevron" taille={18} /></span>
      </div>
      {erreur ? <p className="champ-message" role="alert">{erreur}</p> : aide && <p className="champ-aide">{aide}</p>}
    </div>
  )
}

export function Interrupteur({ titre, consequence, actif, onChange, children }: {
  titre: string; consequence?: ReactNode; actif: boolean; onChange: (v: boolean) => void; children?: ReactNode
}) {
  return (
    <div className="interrupteur-bloc">
      <button className="interrupteur" role="switch" aria-checked={actif} onClick={() => onChange(!actif)}>
        <span className="interrupteur-texte"><b>{titre}</b>{consequence && <small>{consequence}</small>}</span>
        <span className="interrupteur-bouton" aria-hidden="true"><span /></span>
      </button>
      {actif && children && <div className="interrupteur-zone">{children}</div>}
    </div>
  )
}

export type EtatPuce = 'libre' | 'cochee' | 'acquise'
export function PuceChoix({ libelle, etat, raison, onClick }: { libelle: string; etat: EtatPuce; raison?: string; onClick?: () => void }) {
  return (
    <button className={`puce-choix puce-${etat}`} aria-pressed={etat === 'cochee'} disabled={etat === 'acquise'} onClick={onClick}>
      {etat === 'cochee' && <Icone nom="coche" taille={16} />}
      {libelle}{etat === 'acquise' && raison && <span> · {raison}</span>}
    </button>
  )
}

export function BlocChoix({ titre, choisis, max, children, aide, pied }: { titre: string; choisis: number; max: number; children: ReactNode; aide?: string; pied?: ReactNode }) {
  const complet = choisis >= max
  return (
    <fieldset className="bloc-choix">
      <legend><span>{titre}</span><span className={complet ? 'complet' : ''}>{complet && <Icone nom="coche" taille={14} />}{choisis} / {max}</span></legend>
      {aide && <p className="bloc-choix-aide">{aide}</p>}
      <div className="puces-choix">{children}</div>
      {pied}
    </fieldset>
  )
}

export function LienAjout({ libelle, onClick, bloc }: { libelle: string; onClick: () => void; bloc?: boolean }) {
  return (
    <button className={bloc ? 'ajout-bloc' : 'ajout-lien'} onClick={onClick}>
      <Icone nom="ajout" taille={18} />{libelle}
    </button>
  )
}

// RM42 : la source d'un élément qui ne vient pas du SRD (badge discret).
export const BADGE_SOURCE = { pack: 'Pack', 'mes-contenus': 'Mes contenus' } as const
export function BadgeSource({ id }: { id: string }) {
  const s = sourceDe(id)
  return s === 'srd' ? null : <span className="badge">{BADGE_SOURCE[s]}</span>
}

// « suite » : ce qui s'affiche DANS la carte, sous le bouton, quand l'option est choisie (règles à lire, etc.).
export function CarteOption({ nom, resume, choisie, onClick, donne, titreDonne, element, suite }: {
  nom: string; resume: ReactNode; choisie: boolean; onClick: () => void; donne?: string[]; titreDonne?: string; element?: string; suite?: ReactNode
}) {
  const bouton = (
    <button className={`carte-option${choisie ? ' choisie' : ''}`} role="radio" aria-checked={choisie} onClick={(e) => garderEnPlace(e.currentTarget, !!suite && !choisie && 'haut', onClick)}>
      <span className="carte-option-rond" aria-hidden="true" />
      <span className="carte-option-texte">
        <span className="carte-option-nom">{nom}{element && <BadgeSource id={element} />}</span>
        <small>{resume}</small>
        {donne && titreDonne && <span className="carte-option-titre">{titreDonne}</span>}
        {/* Retour JeanPhi du 2026-12-20 : « Libellé : valeur », libellé en gras, comme dans les textes de règles. */}
        {donne && <ul className="traits-de-base">{donne.map((d) => { const i = d.indexOf(' : '); return <li key={d}>{i > 0 ? <><strong>{d.slice(0, i)} :</strong><span>{d.slice(i + 2)}</span></> : d}</li> })}</ul>}
      </span>
    </button>
  )
  // Toujours le même emballage : le bouton n'est pas recréé quand la carte s'ouvre (il garde sa place et le focus).
  const ouverte = choisie && !!suite
  return <div className={ouverte ? 'carte-option-groupe' : undefined}>{bouton}{ouverte && <div className="carte-option-suite">{suite}</div>}</div>
}

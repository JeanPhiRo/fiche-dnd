// Composants de la charte « Fiche D&D » utilisés par le POC.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icone, type NomIcone } from './Icone'
import './ui.css'

export function Carte({ titre, droite, children, className = '' }: { titre?: ReactNode; droite?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`carte ${className}`}>
      {titre && (
        <div className="carte-tete">
          <h2>{titre}</h2>
          {droite && <span className="carte-droite">{droite}</span>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Tuile({ libelle, valeur, onClick, alerte, modifie }: { libelle: string; valeur: ReactNode; onClick?: () => void; alerte?: boolean; modifie?: boolean }) {
  return (
    <button className={`tuile${alerte ? ' tuile-alerte' : ''}`} onClick={onClick}>
      {/* Espaces entre les morceaux : le nom lu (« CA 18 ») = le texte affiché (WCAG 2.5.3). */}
      <span className="etiquette">{libelle}</span>{' '}
      <span className="chiffre-l">{valeur}</span>
      {modifie && <span className="tuile-crayon" role="img" aria-label="modifiée à la main"><Icone nom="crayon" taille={12} /></span>}
    </button>
  )
}

type Variante = 'plein' | 'contour' | 'danger' | 'soin' | 'discret'
export function Bouton({ children, onClick, variante = 'contour', icone, desactive, type = 'button', large, classe }: { children: ReactNode; onClick?: () => void; variante?: Variante; icone?: NomIcone; desactive?: boolean; type?: 'button' | 'submit'; large?: boolean; classe?: string }) {
  return (
    <button type={type} className={`bouton bouton-${variante}${large ? ' bouton-large' : ''}${classe ? ` ${classe}` : ''}`} onClick={onClick} disabled={desactive}>
      {icone && <Icone nom={icone} taille={18} />}
      {children}
    </button>
  )
}

// Feuille qui monte du bas de l'écran, sur un voile. Échap ou le voile la referment.
export type Fermer = { onFermer: () => void }

export function Feuille({ titre, sousTitre, onFermer, children, pied, actions }: { titre: ReactNode; sousTitre?: ReactNode; onFermer: () => void; children: ReactNode; pied?: ReactNode; actions?: ReactNode }) {
  const id = useId()
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef(onFermer)
  fermer.current = onFermer
  // Lot 6c (accessibilité) : le focus entre dans la feuille, y reste (Tab), et revient au bouton d'origine à la fermeture.
  // Échap ne ferme que la feuille du dessus.
  useEffect(() => {
    const origine = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const k = (e: KeyboardEvent) => {
      const b = boite.current
      const feuilles = document.querySelectorAll('.feuille')
      if (!b || feuilles[feuilles.length - 1] !== b) return
      if (e.key === 'Escape') { fermer.current(); return }
      if (e.key !== 'Tab') return
      const f = [...b.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex="0"]')]
      if (!f.length) return
      const [premier, dernier] = [f[0], f[f.length - 1]]
      if (e.shiftKey && (document.activeElement === premier || document.activeElement === b)) { e.preventDefault(); dernier.focus() }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus() }
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); if (origine?.isConnected) origine.focus() }
  }, [])
  return (
    <div className="voile" onClick={onFermer}>
      <div className="feuille" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={boite} onClick={(e) => e.stopPropagation()}>
        <div className="poignee" aria-hidden="true" />
        <div className="feuille-tete">
          <div>
            <h2 id={id}>{titre}</h2>
            {sousTitre && <p className="doux">{sousTitre}</p>}
          </div>
          <span className="feuille-actions">
            {actions}
            <button className="rond" aria-label="Fermer" onClick={onFermer}><Icone nom="fermer" /></button>
          </span>
        </div>
        <div className="feuille-corps">{children}</div>
        {pied && <div className="feuille-pied">{pied}</div>}
      </div>
    </div>
  )
}

// Bloc de calcul : « d'où vient ce chiffre », ligne par ligne, puis le total.
export function Calcul({ lignes, total, leger }: { lignes: { libelle: ReactNode; valeur: string; texte?: boolean; note?: string }[]; total?: { libelle: string; valeur: string }; leger?: boolean }) {
  // leger : les valeurs en texte doux (fiche d'un sort, retour JeanPhi du 2026-12-21).
  return (
    <div className={`calcul${leger ? ' calcul-leger' : ''}`}>
      {lignes.map((l, i) => (
        <div className={`calcul-ligne${l.texte ? ' calcul-texte' : ''}`} key={i}><span>{l.libelle}</span><span className={l.texte || leger ? '' : 'chiffre-m'}>{l.valeur}</span>{l.note && <small className="calcul-note">{l.note}</small>}</div>
      ))}
      {total && <div className="calcul-ligne calcul-total"><span>{total.libelle}</span><span className="chiffre-m">{total.valeur}</span></div>}
    </div>
  )
}

// Pastilles de ressource : pleines = disponibles. Toucher une pastille la dépense ou la rend.
export function Pastilles({ total, restants, couleur = 'or', onChange, libelle }: { total: number; restants: number; couleur?: 'or' | 'arcane' | 'soin'; onChange?: (restants: number) => void; libelle: string }) {
  // Lot 8 : une grande réserve (Imposition des mains, 5 PV par niveau) s'affiche en chiffres.
  if (total > 10) return <span className="pastilles-nombre" aria-label={`${libelle} : ${restants} sur ${total}`}><b>{restants}</b> / {total}</span>
  // Sans onChange, de simples repères (pas de boutons) : la ligne qui les contient peut être un bouton.
  return (
    <span className="pastilles" role="img" aria-label={`${libelle} : ${restants} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const plein = i < restants
        const classe = `pastille pastille-${couleur}${plein ? ' pleine' : ''}`
        return onChange
          ? <button key={i} className={classe} aria-label={plein ? `Dépenser (${libelle})` : `Récupérer (${libelle})`} onClick={() => onChange(plein ? restants - 1 : restants + 1)} />
          : <span key={i} className={`${classe} pastille-fixe`} />
      })}
    </span>
  )
}

export function Segmente<T extends string>({ options, valeur, onChange, libelle }: { options: { id: T; libelle: ReactNode }[]; valeur: T; onChange: (v: T) => void; libelle: string }) {
  return (
    <div className="segmente" role="radiogroup" aria-label={libelle}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={o.id === valeur} onClick={() => onChange(o.id)}>{o.libelle}</button>
      ))}
    </div>
  )
}

export function Compteur({ valeur, onChange, min = 0, max = 9999, libelle, pas = 1, format }: { valeur: number; onChange: (v: number) => void; min?: number; max?: number; libelle: string; pas?: number; format?: (v: number) => string }) {
  const arrondi = (v: number) => Math.round(v * 100) / 100
  return (
    <span className="compteur" role="group" aria-label={libelle}>
      <button className="rond" aria-label="Moins" disabled={valeur <= min} onClick={() => onChange(arrondi(valeur - pas))}><Icone nom="moins" /></button>
      <span className="chiffre-m">{format ? format(valeur) : valeur}</span>
      <button className="rond" aria-label="Plus" disabled={valeur >= max} onClick={() => onChange(arrondi(valeur + pas))}><Icone nom="ajout" /></button>
    </span>
  )
}

export function Bandeau({ titre, texte, action, onAction }: { titre: string; texte: string; action?: string; onAction?: () => void }) {
  return (
    <div className="bandeau" role="status">
      <Icone nom="alerte" />
      <div>
        <strong>{titre}</strong>
        <p>{texte}</p>
        {action && <button className="lien" onClick={onAction}>{action}</button>}
      </div>
    </div>
  )
}

export function Ligne({ titre, sous, droite, icone, onClick, cout }: { titre: ReactNode; sous?: ReactNode; droite?: ReactNode; icone?: NomIcone; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; cout?: 'action' | 'bonus' | 'reaction' | 'autre' }) {
  return (
    <button className="ligne" onClick={onClick}>
      {icone && <span className={`ligne-icone cout-${cout ?? 'autre'}`}><Icone nom={icone} /></span>}
      <span className="ligne-texte">
        <span className="ligne-titre">{titre}</span>
        {sous && <span className="ligne-sous">{sous}</span>}
      </span>
      {droite && <span className="ligne-droite">{droite}</span>}
    </button>
  )
}

export const Badge = ({ children }: { children: ReactNode }) => <span className="badge">{children}</span>

// Bouton rond à bascule (préparer un sort, épingler une attaque) : plein quand il est actif.
export function Bascule({ actif, icone, libelleActif, libelleInactif, onClick, desactive, nu }: { actif: boolean; icone: NomIcone; libelleActif: string; libelleInactif: string; onClick: () => void; desactive?: boolean; nu?: boolean }) {
  return (
    <button className={`${nu ? 'bascule-nu' : 'rond bascule'}${actif ? ' actif' : ''}`} aria-pressed={actif} aria-label={actif ? libelleActif : libelleInactif} title={actif ? libelleActif : libelleInactif}
      onClick={onClick} disabled={desactive}>
      <Icone nom={icone} />
    </button>
  )
}

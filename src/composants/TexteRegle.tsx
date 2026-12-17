// Texte d'une règle du SRD, chargé à la demande (les textes ne sont pas dans le démarrage de l'app).
import { useEffect, useState } from 'react'
import { chargerTextes, extraitRegle, texteCharge, type FamilleTextes, type Regle } from '../referentiel'
import { Carte, Ligne } from './ui'
import { misEnForme } from './TexteMisEnForme'

export function useTexte(famille: FamilleTextes, cle: string) {
  const [texte, setTexte] = useState(() => texteCharge(famille, cle))
  useEffect(() => {
    let actif = true
    chargerTextes(famille).then((t) => { if (actif) setTexte(t[cle]) })
    return () => { actif = false }
  }, [famille, cle])
  return texte
}

// Retour JeanPhi du 2026-12-17 : ouvrir ou masquer une règle ne doit pas faire sauter l'écran.
// La ligne touchée reste à sa place (une autre règle ouverte au-dessus se ferme) ; à l'ouverture, elle monte en haut de la zone.
function zoneDefilante(el: HTMLElement): HTMLElement {
  for (let x = el.parentElement; x; x = x.parentElement) {
    const o = getComputedStyle(x).overflowY
    if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement
}
export function basculerRegle(el: HTMLElement, ouvre: boolean, changer: () => void) {
  const avant = el.getBoundingClientRect().top
  changer()
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!el.isConnected) return
    zoneDefilante(el).scrollBy({ top: el.getBoundingClientRect().top - avant })
    if (ouvre) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
    el.focus({ preventScroll: true })
  }))
}

export function TexteRegle({ famille = 'classes', regle }: { famille?: FamilleTextes; regle: Regle }) {
  const t = useTexte(famille, regle.cle)
  return <div className="texte-regle">{t === undefined ? <span className="doux">Chargement…</span> : misEnForme(extraitRegle(t, regle))}</div>
}

// Lot 5 : une carte de règles à lire une par une (traits d'espèce, aptitudes), texte du SRD à la demande.
// « nu » : sans carte autour, pour se loger dans une autre carte (carte de la classe choisie).
export function ReglesALire({ titre, regles, nu }: { titre: string; regles: { nom: string; famille: FamilleTextes; cle: string }[]; nu?: boolean }) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  const lignes = regles.map((r) => (
    <div key={r.cle}>
      <Ligne titre={r.nom} sous={ouverte === r.cle ? 'Masquer la règle' : 'Lire la règle'} onClick={(e) => basculerRegle(e.currentTarget, ouverte !== r.cle, () => setOuverte(ouverte === r.cle ? null : r.cle))} />
      {ouverte === r.cle && <TexteRegle famille={r.famille} regle={{ cle: r.cle }} />}
    </div>
  ))
  return nu ? <div><h3>{titre}</h3>{lignes}</div> : <Carte titre={titre}>{lignes}</Carte>
}

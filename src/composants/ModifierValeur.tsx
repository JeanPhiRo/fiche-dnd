// RM22, RM23 (maquettes 17a-17c) : « Modifier la valeur à la main », en bas d'une feuille d'info.
// Ajuster : s'ajoute au calcul et le suit. Remplacer : fige la valeur. Raison facultative.
// Ici : le lien et le résumé ; le formulaire se charge à la demande (FormulaireValeur).
import { lazy, Suspense, useState } from 'react'
import { Bouton } from './ui'
import { useModifier, usePerso } from '../etat/magasin'
import type { Personnage } from '../donnees/personnage'
import { poserAjustement } from '../regles/effets'

const FormulaireValeur = lazy(() => import('./FormulaireValeur'))
const signe = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`)

export type ProprietesValeur = {
  cle: string; libelle: string; lire: (p: Personnage) => number; min?: number; max?: number; nommer?: boolean
  pas?: number; format?: (n: number) => string; formatDelta?: (n: number) => string
}

export function ModifierValeur(props: ProprietesValeur) {
  const { cle, libelle, lire, nommer = false, format = String, formatDelta = signe } = props
  const p = usePerso()
  const modifier = useModifier()
  const a = p.ajustements?.[cle]
  const calcule = lire(poserAjustement(p, cle, null))
  const [ouvert, setOuvert] = useState(false)

  if (ouvert)
    return <Suspense fallback={null}><FormulaireValeur {...props} format={format} formatDelta={formatDelta} calcule={calcule} onFini={() => setOuvert(false)} /></Suspense>

  if (a)
    return (
      <div className="carte-creuse modifier-valeur">
        <p><b>{nommer ? `${libelle} : ajustement manuel` : 'Ajustement manuel'}</b> · {a.mode === 'ajuster' ? formatDelta(a.valeur) : `valeur fixée à ${format(a.valeur)}`}{a.raison ? ` (${a.raison})` : ''}</p>
        <p className="doux">Sans lui, l’app calcule {format(calcule)}.</p>
        <div className="grille-2">
          <Bouton onClick={() => setOuvert(true)}>Changer</Bouton>
          <Bouton onClick={() => modifier((q) => poserAjustement(q, cle, null))}>Revenir à {format(calcule)}</Bouton>
        </div>
      </div>
    )

  return <button className="lien modifier-valeur-lien" onClick={() => setOuvert(true)}>{nommer ? `Modifier à la main : ${libelle}` : 'Modifier la valeur à la main'}</button>
}

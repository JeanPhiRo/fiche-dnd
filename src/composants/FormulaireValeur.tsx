// Formulaire « Modifier la valeur à la main » (chargé à la demande depuis ModifierValeur).
import { useState } from 'react'
import { Bouton, Compteur, Segmente } from './ui'
import { Champ } from './formulaires'
import { useModifier, usePerso } from '../etat/magasin'
import { poserAjustement } from '../regles/effets'
import type { ProprietesValeur } from './ModifierValeur'

export default function FormulaireValeur({ cle, libelle, min = -99, max = 999, pas = 1, format, formatDelta, calcule, onFini }: ProprietesValeur & {
  format: (n: number) => string; formatDelta: (n: number) => string; calcule: number; onFini: () => void
}) {
  const p = usePerso()
  const modifier = useModifier()
  const a = p.ajustements?.[cle]
  const [mode, setMode] = useState<'ajuster' | 'remplacer'>(a?.mode ?? 'ajuster')
  const [delta, setDelta] = useState(a?.mode === 'ajuster' ? a.valeur : 0)
  const [fixe, setFixe] = useState(a?.mode === 'remplacer' ? a.valeur : calcule)
  const [raison, setRaison] = useState(a?.raison ?? '')
  const resultat = Math.round((mode === 'ajuster' ? calcule + delta : fixe) * 100) / 100
  const enregistrer = () => {
    const vide = mode === 'ajuster' ? delta === 0 : fixe === calcule
    modifier((q) => poserAjustement(q, cle, vide ? null : { mode, valeur: mode === 'ajuster' ? delta : fixe, ...(raison.trim() ? { raison: raison.trim() } : {}) }))
    onFini()
  }
  return (
    <div className="carte-creuse modifier-valeur">
      <p><b>{libelle} : modifier à la main</b></p>
      <Segmente libelle="Façon de modifier" valeur={mode} onChange={setMode}
        options={[{ id: 'ajuster', libelle: 'Ajuster' }, { id: 'remplacer', libelle: 'Remplacer' }]} />
      <p className="doux">{mode === 'ajuster'
        ? 'Un bonus ou un malus que l’app ne connaît pas. Il s’ajoute au calcul et le suit quand tu changes d’équipement ou de niveau.'
        : 'La valeur est figée : elle ne bouge plus, même si le calcul change.'}</p>
      <div className="ligne-compteur">
        <span>{mode === 'ajuster' ? 'Ajustement' : 'Valeur'}</span>
        {mode === 'ajuster'
          ? <Compteur libelle="Ajustement" valeur={delta} onChange={setDelta} min={-20 * pas} max={20 * pas} pas={pas} format={formatDelta} />
          : <Compteur libelle="Valeur" valeur={fixe} onChange={setFixe} min={min} max={max} pas={pas} format={format} />}
      </div>
      <p>Calcul de l’app : <b>{format(calcule)}</b> · résultat : <b className="chiffre-m">{format(resultat)}</b></p>
      <Champ libelle="Raison (facultatif)" valeur={raison} onChange={setRaison} exemple="Ex. : bénédiction du MJ" />
      <div className="grille-2">
        <Bouton onClick={onFini}>Annuler</Bouton>
        <Bouton variante="plein" onClick={enregistrer}>Enregistrer</Bouton>
      </div>
    </div>
  )
}

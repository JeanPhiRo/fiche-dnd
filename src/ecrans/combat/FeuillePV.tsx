// Feuille PV : dégâts, soins, PV temporaires, rappel de concentration (RM6 à RM8).
import { useState } from 'react'
import { Bouton, Feuille, Segmente, type Fermer } from '../../composants/ui'
import { JetD20 } from '../../composants/Lanceur'
import { useModifier, usePerso } from '../../etat/magasin'
import { sort as sortRef } from '../../referentiel'
import { sauvegardes } from '../../regles/caracteristiques'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { ajouterTemporaires, appliquerDegats, appliquerSoins, ddConcentration, pvMax } from '../../regles/defense'

export function FeuillePV({ mode: initial, onFermer }: Fermer & { mode: 'degats' | 'soins' }) {
  const p = usePerso()
  const modifier = useModifier()
  const [mode, setMode] = useState<'degats' | 'soins' | 'temporaires'>(initial)
  const [n, setN] = useState('')
  const [rappel, setRappel] = useState<{ dd: number; sort: string } | null>(null)
  const valeur = Math.max(0, Math.floor(Number(n) || 0))
  const appliquer = () => {
    if (!valeur) return
    if (mode === 'degats') {
      const pv = appliquerDegats(p, valeur)
      const conc = p.concentration && pv.actuels > 0 ? p.concentration : null
      modifier((q) => ({ ...q, pv, concentration: pv.actuels === 0 ? null : q.concentration }))
      if (conc) { setRappel({ dd: ddConcentration(valeur), sort: sortRef(conc)?.nom ?? conc }); return }
    } else if (mode === 'soins') {
      modifier((q) => ({ ...q, pv: appliquerSoins(q, valeur), jetsContreLaMort: { reussites: 0, echecs: 0 } }))
    } else modifier((q) => ({ ...q, pv: ajouterTemporaires(q, valeur) }))
    onFermer()
  }
  if (rappel)
    return (
      <Feuille titre="Concentration" sousTitre={`Pour garder ${rappel.sort}`} onFermer={onFermer}
        pied={<><Bouton onClick={() => { modifier((q) => ({ ...q, concentration: null })); onFermer() }}>Je l’ai perdue</Bouton><Bouton variante="plein" onClick={onFermer}>Je la garde</Bouton></>}>
        <p>Jet de sauvegarde de Constitution, <b>DD {rappel.dd}</b> (la moitié des dégâts, au moins 10).</p>
        <JetD20 libelle="JS Constitution" bonus={sauvegardes(p).con.bonus} jet="sauvegarde" carac="con" />
      </Feuille>
    )
  return (
    <Feuille titre="Points de vie" sousTitre={`${p.pv.actuels} sur ${pvMax(p)}${p.pv.temporaires ? ` · +${p.pv.temporaires} temporaires` : ''}`} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!valeur} onClick={appliquer}>
        {mode === 'degats' ? `Retirer ${valeur || ''} PV` : mode === 'soins' ? `Rendre ${valeur || ''} PV` : `Ajouter ${valeur || ''} PV temporaires`}</Bouton>}>
      <Segmente libelle="Type" valeur={mode} onChange={setMode}
        options={[{ id: 'degats', libelle: 'Dégâts' }, { id: 'soins', libelle: 'Soins' }, { id: 'temporaires', libelle: 'Temporaires' }]} />
      <input className="saisie-nombre" inputMode="numeric" pattern="[0-9]*" autoFocus aria-label="Nombre de points de vie" placeholder="0" value={n}
        onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && appliquer()} />
      <p className="doux">
        {mode === 'degats' ? 'Les PV temporaires partent en premier.' : mode === 'soins' ? 'Jamais au-delà du maximum.' : 'Ils ne s’additionnent pas : on garde le plus grand nombre.'}
      </p>
      <ModifierValeur cle="pv-max" libelle="PV maximum" lire={pvMax} min={1} max={999} />
    </Feuille>
  )
}

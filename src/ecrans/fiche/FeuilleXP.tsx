// Lot 4 : la feuille Expérience (RM5). Ajouter de l'XP, voir le prochain seuil, passer en jalons,
// et lancer la montée de niveau : elle n'est jamais automatique.
import { useState } from 'react'
import { Bouton, Feuille } from '../../composants/ui'
import { Champ, Interrupteur } from '../../composants/formulaires'
import { useMagasin, useModifier, usePerso } from '../../etat/magasin'
import { niveauTotal } from '../../regles/caracteristiques'
import { peutMonter, seuilXp } from '../../regles/progression'
import { libelleClasses, libelleHistorique, libelleSousClasses } from '../../regles/identite'

const nb = (n: number) => n.toLocaleString('fr-BE')

export default function FeuilleXP({ onFermer }: { onFermer: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const ouvrirMontee = useMagasin((e) => e.ouvrirMontee)
  const [ajout, setAjout] = useState('')
  const niv = niveauTotal(p)
  const seuil = niv < 20 ? seuilXp(niv + 1) : null
  const n = Math.round(Number(ajout.replace(',', '.')))
  const valide = Number.isFinite(n) && n > 0
  const jalons = p.progression === 'jalons'
  const ajouter = () => { if (valide) { modifier((q) => ({ ...q, xp: q.xp + n })); setAjout('') } }
  const monter = () => { onFermer(); ouvrirMontee() }

  return (
    <Feuille titre={`Niveau ${niv}`} sousTitre={<>{[libelleClasses(p), ...libelleSousClasses(p)].join(' · ')}<br />Historique : {libelleHistorique(p)}<br />{jalons ? 'Progression par jalons' : `${nb(p.xp)} XP`}</>} onFermer={onFermer}>
      {!jalons && (
        <>
          {seuil !== null && (
            <div className="xp-jauge">
              <div className="xp-barre" aria-hidden="true"><span style={{ width: `${Math.min(100, (p.xp / seuil) * 100)}%` }} /></div>
              <p className="doux">{p.xp >= seuil ? `Seuil du niveau ${niv + 1} atteint (${nb(seuil)} XP).` : `Encore ${nb(seuil - p.xp)} XP avant le niveau ${niv + 1} (${nb(seuil)} XP).`}</p>
            </div>
          )}
          <form className="xp-ajout" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
            <Champ libelle="XP gagnés" type="number" valeur={ajout} onChange={setAjout} exemple="Ex. 450" unite="XP" />
            <Bouton type="submit" variante="plein" desactive={!valide}>Ajouter</Bouton>
          </form>
        </>
      )}
      {niv < 20 && peutMonter(p) && (
        <Bouton variante="plein" large icone="etoile" onClick={monter}>Monter au niveau {niv + 1}</Bouton>
      )}
      {jalons && niv < 20 && <p className="doux">Le MJ te dit quand tu passes au niveau suivant : touche le bouton à ce moment-là.</p>}
      {niv === 20 && <p className="doux">Niveau maximum atteint.</p>}
      <Interrupteur titre="Progression par jalons" actif={jalons}
        consequence={jalons ? 'L’XP n’est plus suivie.' : 'Si ton MJ fait monter tout le groupe à des moments clés, sans XP.'}
        onChange={(v) => modifier((q) => ({ ...q, progression: v ? 'jalons' : 'xp' }))} />
    </Feuille>
  )
}

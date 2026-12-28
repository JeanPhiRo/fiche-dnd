// Lot 4 : la feuille Expérience (RM5). Ajouter de l'XP, voir le prochain seuil, passer en jalons,
// et lancer la montée de niveau : elle n'est jamais automatique.
import { useState } from 'react'
import { Bouton, Feuille } from '../../composants/ui'
import { Champ, Interrupteur } from '../../composants/formulaires'
import { useMagasin, useModifier, usePerso } from '../../etat/magasin'
import { niveauTotal } from '../../regles/caracteristiques'
import { peutMonter, seuilXp } from '../../regles/progression'
import { libelleClasses, libelleHistorique, libelleSousClasses } from '../../regles/identite'
import { classes, sousClasses } from '../../referentiel'
import { classesLanceuses, incantation, niveauLanceur, texteEmplacements } from '../../regles/sorts'
import { texteDesDeVie } from '../../regles/repos'
import { signe } from '../../regles/caracteristiques'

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
      {p.niveaux.length > 1 && <NiveauxDeClasse />}
      <Interrupteur titre="Progression par jalons" actif={jalons}
        consequence={jalons ? 'L’XP n’est plus suivie.' : 'Si ton MJ fait monter tout le groupe à des moments clés, sans XP.'}
        onChange={(v) => modifier((q) => ({ ...q, progression: v ? 'jalons' : 'xp' }))} />
    </Feuille>
  )
}

// Lot 9 (maquette 21c) : les niveaux de classe d'un personnage multiclassé, avec le DD de chaque classe lanceuse
// et le niveau de lanceur qui donne les emplacements (table commune, RM71).
function NiveauxDeClasse() {
  const p = usePerso()
  const lanceurs = classesLanceuses(p)
  const nl = niveauLanceur(p)
  return (
    <div className="pile">
      <h3>Niveaux de classe</h3>
      <ul className="liste-simple">
        {p.niveaux.map((n) => {
          const c = classes[n.classe]
          const inc = c?.incantation ? incantation(p, n.classe) : null
          return (
            <li key={n.classe}><b>{c?.nom ?? n.classe} {n.niveau}</b>{n.sousClasse ? ` · ${sousClasses[n.sousClasse]?.nom ?? n.sousClasse}` : ''} · d{c?.deDeVie}
              {inc && <span className="doux"> · sorts : DD {inc.dd}, attaque {signe(inc.attaque)}</span>}</li>
          )
        })}
      </ul>
      <p className="doux">Dés de vie : {texteDesDeVie(p)}. Bonus de maîtrise et seuils d’XP suivent le niveau total.</p>
      {lanceurs.length > 0 && <p className="doux">{nl > 0 && lanceurs.length > 1 ? `Niveau de lanceur ${nl} : ` : 'Emplacements : '}{texteEmplacements(p)}.</p>}
    </div>
  )
}

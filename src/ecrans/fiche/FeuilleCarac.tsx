// Feuille d'info d'une caractéristique et de son jet de sauvegarde.
import { useState } from 'react'
import { Calcul, Feuille, Segmente, type Fermer } from '../../composants/ui'
import { JetD20 } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import { classes } from '../../referentiel'
import type { Carac } from '../../referentiel/schemas'
import { bonusMaitrise, modificateur, niveauTotal, NOM_CARAC, sauvegardes, signe, valeurs } from '../../regles/caracteristiques'

const PHRASE_MOD = (v: number) => `${v} − 10 = ${v - 10}, divisé par 2 et arrondi vers le bas : ${signe(modificateur(v))}.`

export function FeuilleCarac({ carac, onFermer }: Fermer & { carac: Carac }) {
  const p = usePerso()
  const v = valeurs(p)[carac]
  const bonus = p.origine.bonus[carac] ?? 0
  const js = sauvegardes(p, classes[p.niveaux[0].classe].sauvegardes)[carac]
  const [jet, setJet] = useState<'test' | 'js'>('test')
  return (
    <Feuille titre={NOM_CARAC[carac]} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Tableau standard', valeur: String(p.caracteristiques[carac]) }, ...(bonus ? [{ libelle: `Acolyte +${bonus}`, valeur: `+${bonus}` }] : []),
        { libelle: 'Valeur', valeur: String(v) }]} total={{ libelle: 'Modificateur', valeur: signe(modificateur(v)) }} />
      <p className="doux">{PHRASE_MOD(v)}</p>
      <Segmente libelle="Jet" valeur={jet} onChange={setJet} options={[{ id: 'test', libelle: 'Test' }, { id: 'js', libelle: `Sauvegarde${js.maitrise ? ' (maîtrisée)' : ''}` }]} />
      <JetD20 key={jet} libelle={jet === 'js' ? `JS ${NOM_CARAC[carac]}` : NOM_CARAC[carac]} bonus={jet === 'js' ? js.bonus : modificateur(v)} />
      {jet === 'js' && <p className="doux">JS = jet de sauvegarde : tu résistes à un effet. {js.maitrise ? `Ta classe le maîtrise : bonus de maîtrise ${signe(bonusMaitrise(niveauTotal(p)))} ajouté.` : ''}</p>}
    </Feuille>
  )
}

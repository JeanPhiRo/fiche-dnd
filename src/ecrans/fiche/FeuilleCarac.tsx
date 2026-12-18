// Feuille d'info d'une caractéristique et de son jet de sauvegarde.
import { useState } from 'react'
import { Calcul, Feuille, Segmente, type Fermer } from '../../composants/ui'
import { JetD20 } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import type { Carac } from '../../referentiel/schemas'
import { codeActif } from '../../regles/effets'
import { augmentations, bonusMaitrise, caracteristiquesPrincipales, malusEpuisement, modificateur, niveauTotal, NOM_CARAC, sauvegardes, signe, valeurs } from '../../regles/caracteristiques'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { libelleHistorique } from '../../regles/identite'

const PHRASE_MOD = (v: number) => `${v} − 10 = ${v - 10}, divisé par 2 et arrondi vers le bas : ${signe(modificateur(v))}.`

export function FeuilleCarac({ carac, onFermer }: Fermer & { carac: Carac }) {
  const p = usePerso()
  const v = valeurs(p)[carac]
  const bonus = p.origine.bonus[carac] ?? 0
  const js = sauvegardes(p)[carac]
  const principale = caracteristiquesPrincipales(p).filter((x) => x.carac === carac)
  const [jet, setJet] = useState<'test' | 'js'>('test')
  return (
    <Feuille titre={NOM_CARAC[carac]} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Tableau standard', valeur: String(p.caracteristiques[carac]) }, ...(bonus ? [{ libelle: `${libelleHistorique(p)} +${bonus}`, valeur: `+${bonus}` }] : []),
        ...augmentations(p, carac).map((a) => ({ libelle: `${a.libelle} +${a.valeur}`, valeur: `+${a.valeur}` })),
        { libelle: 'Valeur', valeur: String(v) }]} total={{ libelle: 'Modificateur', valeur: signe(modificateur(v)) }} />
      <p className="doux">{PHRASE_MOD(v)}</p>
      {principale.map((x) => (
        <p key={x.classe} className="doux"><b>Caractéristique principale de ta classe ({x.classe}).</b>
          {x.auChoix ? ` Au choix : ${x.auChoix.map((c) => NOM_CARAC[c]).join(' ou ')}. Je marque la plus haute.` : ''}</p>
      ))}
      <Segmente libelle="Jet" valeur={jet} onChange={setJet} options={[{ id: 'test', libelle: 'Test' }, { id: 'js', libelle: `Sauvegarde${js.maitrise ? ' (maîtrisée)' : ''}` }]} />
      <JetD20 key={`jet-${jet}`} libelle={jet === 'js' ? `JS ${NOM_CARAC[carac]}` : NOM_CARAC[carac]} bonus={jet === 'js' ? js.bonus : modificateur(v) + malusEpuisement(p)} jet={jet === 'js' ? 'sauvegarde' : 'test'} carac={carac} />
      {jet === 'js'
        ? <ModifierValeur key="js" cle={`sauvegarde:${carac}`} libelle={`JS ${NOM_CARAC[carac]}`} lire={(q) => sauvegardes(q)[carac].bonus} min={-10} max={30} />
        : <ModifierValeur key="v" cle={`carac:${carac}`} libelle={NOM_CARAC[carac]} lire={(q) => valeurs(q)[carac]} min={1} max={30} />}
      {jet === 'js' && <p className="doux">JS = jet de sauvegarde : tu résistes à un effet. {js.maitrise ? `Ta classe le maîtrise : bonus de maîtrise ${signe(bonusMaitrise(niveauTotal(p)))} ajouté.` : ''}{codeActif(p, 'aura-de-protection') ? ` Aura de protection : ${signe(Math.max(1, modificateur(valeurs(p).cha)))} (Charisme) ajouté.` : ''}</p>}
    </Feuille>
  )
}

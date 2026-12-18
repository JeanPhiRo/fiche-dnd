// Feuille d'une ligne d'attaque de Combat (une ligne de sort ouvre la feuille du sort).
import { useState } from 'react'
import { Bascule, Calcul, Feuille, type Fermer } from '../../composants/ui'
import { FeuilleSort } from '../sorts/FeuilleSort'
import { JetD20, JetDes } from '../../composants/Lanceur'
import { signe } from '../../regles/caracteristiques'
import { basculerEpingle, type LigneAttaque } from '../../regles/combat'
import { useModifier, usePerso } from '../../etat/magasin'

export function FeuilleAttaque({ ligne, onFermer }: Fermer & { ligne: LigneAttaque }) {
  const p = usePerso()
  const modifier = useModifier()
  const [info, setInfo] = useState<string | null>(null)
  if (ligne.sort) return <FeuilleSort id={ligne.sort} onFermer={onFermer} />
  const a = ligne
  // Retour JeanPhi du 2026-12-18 : on peut désépingler une arme depuis sa feuille, comme un sort.
  const epingle = p.favoris.epingles.includes(a.id)
  return (
    <Feuille titre={a.nom} sousTitre={a.sous} onFermer={onFermer}
      actions={<Bascule nu actif={epingle} icone="epingle" libelleActif="Désépingler de l’écran Combat" libelleInactif="Épingler sur l’écran Combat"
        onClick={() => { modifier((q) => basculerEpingle(q, a.id)); setInfo(epingle ? 'Retiré des épinglés de l’écran Combat.' : 'Épinglé sur l’écran Combat.') }} />}>
      {info && <div className="info-ligne" role="status"><span>{info}</span></div>}
      <Calcul lignes={[{ libelle: 'Attaque', valeur: a.annonce,
          note: a.maitrise === undefined ? undefined : a.maitrise ? `dont bonus de maîtrise ${signe(a.maitrise)}` : 'sans bonus de maîtrise : arme non maîtrisée' }, { libelle: 'Dégâts', valeur: `${a.degats} ${a.typeDegats ?? ''}` },
        ...(a.critique ? [{ libelle: 'Coup critique', valeur: `${a.critique} ou plus` }] : []),
        ...(a.rage ? [{ libelle: 'Dont dégâts de Rage', valeur: signe(a.rage) }] : []),
        ...(a.botte ? [{ libelle: `Botte d’arme : ${a.botte.nom}`, valeur: `DD ${a.botte.dd}` }] : [])]} />
      <JetD20 nom={a.nom} libelle="Pour toucher" bonus={a.bonus ?? 0} jet="attaque" />
      <JetDes nom={a.nom} formule={a.degats} libelle={`Dégâts ${a.typeDegats ?? ''}`} critique />
      {a.sournoise && <>
        <p className="doux">Attaque sournoise : une fois par tour, si tu as l’Avantage, ou si un allié est à 1,50 m de la cible. Pas avec le Désavantage.</p>
        <JetDes nom={`${a.nom} : attaque sournoise`} formule={a.sournoise} libelle="Dégâts de l’attaque sournoise" bouton={`+ sournoise ${a.sournoise}`} critique />
      </>}
      {a.frenesie && <>
        <p className="doux">Frénésie : une fois par tour, au premier coup qui touche après une Attaque téméraire.</p>
        <JetDes nom={`${a.nom} : frénésie`} formule={a.frenesie} libelle="Dégâts de la frénésie" bouton={`+ frénésie ${a.frenesie}`} critique />
      </>}
    </Feuille>
  )
}

// « V, S, M (un symbole sacré…) » → le matériel entre parenthèses.

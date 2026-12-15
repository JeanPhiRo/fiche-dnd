// Feuille d'une ligne d'attaque de Combat (une ligne de sort ouvre la feuille du sort).
import { Calcul, Feuille, type Fermer } from '../../composants/ui'
import { FeuilleSort } from '../sorts/FeuilleSort'
import { JetD20, JetDes } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import { bonusMaitrise, niveauTotal, signe } from '../../regles/caracteristiques'
import { type LigneAttaque } from '../../regles/combat'

export function FeuilleAttaque({ ligne, onFermer }: Fermer & { ligne: LigneAttaque }) {
  const p = usePerso()
  if (ligne.sort) return <FeuilleSort id={ligne.sort} onFermer={onFermer} />
  const a = ligne
  return (
    <Feuille titre={a.nom} sousTitre={a.sous} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Attaque', valeur: a.annonce }, { libelle: 'Dégâts', valeur: `${a.degats} ${a.typeDegats ?? ''}` },
        ...(a.critique ? [{ libelle: 'Coup critique', valeur: `${a.critique} ou plus` }] : []),
        ...(a.botte ? [{ libelle: `Botte d’arme : ${a.botte.nom}`, valeur: `DD ${a.botte.dd}` }] : [])]} />
      <JetD20 nom={a.nom} libelle="Pour toucher" bonus={a.bonus ?? 0} jet="attaque" />
      <JetDes nom={a.nom} formule={a.degats} libelle={`Dégâts ${a.typeDegats ?? ''}`} critique />
      <p className="doux">Bonus de maîtrise {signe(bonusMaitrise(niveauTotal(p)))} compris si tu maîtrises l’arme.</p>
    </Feuille>
  )
}

// « V, S, M (un symbole sacré…) » → le matériel entre parenthèses.

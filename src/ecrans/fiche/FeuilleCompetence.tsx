// Feuille d'info d'une compétence : description SRD et calcul.
import { Calcul, Feuille, type Fermer } from '../../composants/ui'
import { JetD20 } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import { useTexte } from '../../composants/TexteRegle'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { bonusMaitrise, competencesCalculees, modificateur, niveauTotal, NOM_CARAC, signe, valeurs, type LigneCompetence } from '../../regles/caracteristiques'

export function FeuilleCompetence({ c: c0, onFermer }: Fermer & { c: LigneCompetence }) {
  const p = usePerso()
  const c = competencesCalculees(p).find((x) => x.id === c0.id) ?? c0
  const mod = modificateur(valeurs(p)[c.carac])
  const pb = bonusMaitrise(niveauTotal(p))
  const description = useTexte('competences', c.id)
  return (
    <Feuille titre={c.nom} sousTitre={`${c.carac.toUpperCase()}${c.maitrise ? ` · maîtrisée (${c.source})` : ''}`} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: NOM_CARAC[c.carac], valeur: signe(mod) }, ...(c.maitrise ? [{ libelle: 'Maîtrise', valeur: signe(pb) }] : []),
        ...(c.expertise ? [{ libelle: 'Expertise', valeur: signe(pb) }] : []), ...(c.autres ?? []).map((x) => ({ libelle: x.libelle, valeur: signe(x.valeur) }))]} total={{ libelle: 'Bonus', valeur: signe(c.bonus) }} />
      <JetD20 libelle={c.nom} bonus={c.bonus} jet="test" />
      <ModifierValeur cle={`competence:${c.id}`} libelle={c.nom} lire={(q) => competencesCalculees(q).find((x) => x.id === c.id)!.bonus} min={-10} max={30} />
      <div className="texte-regle">
        <p><b>À quoi elle sert.</b> {description ?? '…'}</p>
        <p>Quand le MJ te demande un test de {NOM_CARAC[c.carac]} ({c.nom}), lance un d20 et ajoute ton bonus. Tu réussis si tu atteins le degré de difficulté (DD) qu’il a fixé : 10 facile, 15 moyen, 20 difficile.</p>
        <p>{c.maitrise
          ? `Tu la maîtrises${c.source ? ` (${c.source})` : ''} : ton bonus de maîtrise ${signe(pb)} s’ajoute${c.expertise ? ' deux fois, grâce à l’Expertise' : ''}.`
          : `Tu ne la maîtrises pas : seul ton modificateur de ${NOM_CARAC[c.carac]} compte.`}</p>
        {c.id === 'perception' && <p>Sans même lancer de dé, ta Perception passive (10 + ce bonus) indique ce que tu remarques sans chercher.</p>}
      </div>
    </Feuille>
  )
}

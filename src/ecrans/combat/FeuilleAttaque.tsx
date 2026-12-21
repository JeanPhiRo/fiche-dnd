// Feuille d'une ligne d'attaque de Combat (une ligne de sort ouvre la feuille du sort).
import { lazy, Suspense, useState } from 'react'
import { Bascule, Calcul, Compteur, Feuille, type Fermer } from '../../composants/ui'
import { changerMunitions, nombreMunitions } from '../../regles/munitions'
import { FeuilleSort } from '../sorts/FeuilleSort'
import { JetD20, JetDes } from '../../composants/Lanceur'
import { basculerEpingle, type LigneAttaque } from '../../regles/combat'
import { useModifier, usePerso } from '../../etat/magasin'
import { BoutonPlace } from '../../composants/BoutonPlace'

// Propriétés magiques de l'arme et texte de l'objet magique du SRD : le même bloc que dans le Sac.
const DetailMagique = lazy(() => import('../sac/DetailMagique'))

export function FeuilleAttaque({ ligne, onFermer }: Fermer & { ligne: LigneAttaque }) {
  const p = usePerso()
  const modifier = useModifier()
  const [info, setInfo] = useState<string | null>(null)
  if (ligne.sort) return <FeuilleSort id={ligne.sort} onFermer={onFermer} />
  const a = ligne
  // Mains nues (moine) : pas d'objet à ranger, on garde l'épingle.
  const epingle = p.favoris.epingles.includes(a.id)
  const objet = a.objet ? p.objets.find((o) => o.id === a.objet) : undefined
  return (
    <Feuille titre={a.nom} sousTitre={a.sous} onFermer={onFermer}
      // Retour JeanPhi du 2026-12-19 : une arme se range depuis Combat avec la besace, à gauche de la croix ; elle quitte l'écran.
      actions={a.objet ? <BoutonPlace id={a.objet} nom={a.nom} place="equipe" apres={onFermer} /> : <Bascule nu actif={epingle} icone="epingle" libelleActif="Désépingler de l’écran Combat" libelleInactif="Épingler sur l’écran Combat"
        onClick={() => { modifier((q) => basculerEpingle(q, a.id)); setInfo(epingle ? 'Retiré de l’écran Combat et rangé dans le sac.' : 'Épinglé sur l’écran Combat et équipé.') }} />}>
      {info && <div className="info-ligne" role="status"><span>{info}</span></div>}
      <Calcul lignes={[{ libelle: 'Attaque', valeur: a.annonce,
          note: a.detailAttaque }, { libelle: 'Dégâts', valeur: `${a.degatsBase ?? a.degats} ${a.typeDegats ?? ''}`, note: a.detailDegats },
        // Retour JeanPhi du 2026-12-18 : un type de dégâts par ligne.
        ...(a.degatsEnPlus ?? []).map((d) => ({ libelle: 'En plus', valeur: `${d.de} ${d.type}` })),
        ...(a.critique ? [{ libelle: 'Coup critique', valeur: `${a.critique} ou plus` }] : []),
        ...(a.botte ? [{ libelle: `Botte d’arme : ${a.botte.nom}`, valeur: `DD ${a.botte.dd}` }] : [])]} />
      {a.munitions && (
        <div className="champ-ligne"><span className="etiquette">{a.munitions.charAt(0).toUpperCase() + a.munitions.slice(1)}</span>
          <Compteur libelle={`Nombre de ${a.munitions}`} valeur={nombreMunitions(p, a.munitions)} onChange={(n) => modifier((q) => changerMunitions(q, a.munitions!, n))} /></div>
      )}
      {objet && (objet.magie || objet.objetMagique) && <Suspense fallback={null}><DetailMagique o={objet} /></Suspense>}
      <JetD20 nom={a.nom} libelle="Pour toucher" bonus={a.bonus ?? 0} jet="attaque" />
      <JetDes nom={a.nom} formule={a.degats} libelle={a.degatsEnPlus ? 'Dégâts au total' : `Dégâts ${a.typeDegats ?? ''}`} critique
        parties={a.degatsEnPlus && [{ formule: a.degatsBase ?? a.degats, type: a.typeDegats ?? '' }, ...a.degatsEnPlus.map((d) => ({ formule: d.de, type: d.type }))]} />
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

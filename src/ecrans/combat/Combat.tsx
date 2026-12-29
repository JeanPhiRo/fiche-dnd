import { lazy, Suspense, useState } from 'react'
import { Bandeau, Bouton, Carte, Pastilles, Tuile } from '../../composants/ui'
import { estModifie, resistancesDetaillees } from '../../regles/effets'
import { useModifier, usePerso, lancer, noterLancer } from '../../etat/magasin'
import { sort as sortRef } from '../../referentiel'
import { attaques, type LigneAttaque as TypeLigne } from '../../regles/combat'
import { EtoileInspiration, JaugePV, LegendeCouts, LigneAttaque, PastillesSort, PuceEtat } from '../../composants/jeu'
import { classeArmure, initiative, jetContreLaMort, pvMax } from '../../regles/defense'
import { alertes, formatMetres, vitesse } from '../../regles/inventaire'
import { signe } from '../../regles/caracteristiques'
import { emplacements } from '../../regles/sorts'
import { desDeVie, estConduitDivin, ressources } from '../../regles/repos'
import { rappelCapacite, rechargeTexte } from '../../regles/capacites'
import { contrainteJet, EPUISEMENT_MORTEL, etatsInclus, modeImpose, nomEtat } from '../../regles/etats'
const FeuilleCapacite = lazy(() => import('./FeuilleCapacite').then((m) => ({ default: m.FeuilleCapacite })))
const FeuilleInspiration = lazy(() => import('./FeuilleCapacite').then((m) => ({ default: m.FeuilleInspiration })))
const FeuilleAjouterEtat = lazy(() => import('./FeuilleEtats').then((m) => ({ default: m.FeuilleAjouterEtat })))
const FeuilleEtat = lazy(() => import('./FeuilleEtats').then((m) => ({ default: m.FeuilleEtat })))
const FeuilleConcentration = lazy(() => import('./FeuilleEtats').then((m) => ({ default: m.FeuilleConcentration })))
const FeuilleResistance = lazy(() => import('./FeuilleEtats').then((m) => ({ default: m.FeuilleResistance })))
const FeuilleConduit = lazy(() => import('./FeuilleConduit').then((m) => ({ default: m.FeuilleConduit })))
import { EnTete } from '../../composants/EnTete'
import { FeuilleAttaque } from './FeuilleAttaque'
import { FeuilleCA } from './FeuilleCA'
import { FeuilleInitiative } from './FeuilleInitiative'
import { FeuillePV } from './FeuillePV'
import { FeuilleVitesse } from './FeuilleVitesse'
import { sonVingt } from '../../composants/son'

type Ouvert = null | 'ca' | 'ini' | 'vit' | 'degats' | 'soins' | { conduit: string } | 'inspiration' | 'etats' | 'concentration' | { etat: string } | { resistance: string } | { capacite: string } | { ligne: TypeLigne }

export function Combat({ versSac }: { versSac: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<Ouvert>(null)
  const fermer = () => setOuvert(null)
  const max = pvMax(p)
  const v = vitesse(p)
  const { favoris } = attaques(p)
  const emp = emplacements(p)
  const res = ressources(p)
  const ddv = desDeVie(p)
  const al = alertes(p)
  const conc = p.concentration ? sortRef(p.concentration) : null
  // Les résistances données seulement par la Rage restent dans la puce « En rage ».
  const resist = resistancesDetaillees(p).filter((r) => r.sources.some((x) => x.type !== 'mode'))
  const modeAttaque = modeImpose(contrainteJet(p, 'attaque'))

  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {p.epuisement >= EPUISEMENT_MORTEL && <Bandeau titre="Épuisement 6" texte="À ce niveau, ton personnage meurt. Seule une magie puissante peut le ramener." action="Voir l’épuisement" onAction={() => setOuvert({ etat: 'epuisement' })} />}
        {al.map((a) => <Bandeau key={a.id} titre={a.titre} texte={a.texte} action="Voir le sac" onAction={versSac} />)}
        <Carte>
          <JaugePV actuels={p.pv.actuels} max={max} temporaires={p.pv.temporaires} onClick={() => setOuvert('degats')} />
          <div className="grille-2 espace-haut">
            <Bouton variante="danger" icone="moins" onClick={() => setOuvert('degats')}>Dégâts</Bouton>
            <Bouton variante="soin" icone="ajout" onClick={() => setOuvert('soins')}>Soins</Bouton>
          </div>
          {/* Lot 5 (14a) : états en rouge, concentration en arcane, et de quoi en ajouter. */}
          <div className="puces espace-haut">
            {conc && <PuceEtat concentration libelle={`Concentration : ${conc.nom}`} onClick={() => setOuvert('concentration')} />}
            {/* Lot 7 : la rage se voit ici ; on y met fin à la main (le repos la termine aussi). */}
            {resist.map((r) => <PuceEtat key={r.degats} concentration libelle={`Résistance : ${r.degats}`} onClick={() => setOuvert({ resistance: r.degats })} />)}
            {p.modes?.includes('rage') && <><PuceEtat mode libelle="En rage" onClick={() => setOuvert({ capacite: 'rage' })} />
              <button className="lien" onClick={() => modifier((q) => ({ ...q, modes: (q.modes ?? []).filter((m) => m !== 'rage') }))}>Finir</button></>}
            {/* Lot 8b : Sorcellerie innée (1 minute) : DD +1 et Avantage aux attaques de sort. */}
            {p.modes?.includes('sorcellerie-innee') && <><PuceEtat mode libelle="Sorcellerie innée" onClick={() => setOuvert({ capacite: 'sorcellerie-innee' })} />
              <button className="lien" onClick={() => modifier((q) => ({ ...q, modes: (q.modes ?? []).filter((m) => m !== 'sorcellerie-innee') }))}>Finir</button></>}
            {p.epuisement > 0 && <PuceEtat libelle={`Épuisement ${p.epuisement}`} onClick={() => setOuvert({ etat: 'epuisement' })} />}
            {p.etats.map((e) => <PuceEtat key={e} libelle={nomEtat(e)} onClick={() => setOuvert({ etat: e })} />)}
            {Object.keys(etatsInclus(p)).map((e) => <PuceEtat key={e} inclus libelle={nomEtat(e)} onClick={() => setOuvert({ etat: e })} />)}
            <button className="puce puce-ajout" onClick={() => setOuvert('etats')}>+ État</button>
          </div>
        </Carte>

        {p.pv.actuels === 0 && (
          <Carte titre="Jets contre la mort" droite="10 ou plus = réussite">
            <div className="mort">
              <span>Réussites <Pastilles libelle="Réussites" total={3} restants={p.jetsContreLaMort.reussites} couleur="soin" /></span>
              <span>Échecs <Pastilles libelle="Échecs" total={3} restants={p.jetsContreLaMort.echecs} couleur="or" /></span>
            </div>
            <Bouton variante="plein" large icone="d20" onClick={() => modifier((q) => { const de = lancer(20); noterLancer('Jet contre la mort : d20', [de], de); if (de === 20) sonVingt(); const r = jetContreLaMort(q, de); return { ...q, pv: r.pv, jetsContreLaMort: r.jetsContreLaMort } })}>
              Lancer un jet contre la mort
            </Bouton>
            {p.jetsContreLaMort.echecs >= 3 && <p className="doux">Trois échecs : ton personnage meurt. Un soin magique ou une résurrection reste possible.</p>}
          </Carte>
        )}

        <div className="grille-3">
          <Tuile libelle="CA" valeur={classeArmure(p).total} modifie={estModifie(p, 'ca')} onClick={() => setOuvert('ca')} />
          <Tuile libelle="Initiative" valeur={signe(initiative(p).total)} modifie={estModifie(p, 'initiative')} onClick={() => setOuvert('ini')} />
          <Tuile libelle="Vitesse" valeur={formatMetres(v.metres)} alerte={v.metres < 9} modifie={estModifie(p, 'vitesse')} onClick={() => setOuvert('vit')} />
        </div>

        <Carte titre="Attaques">
          {favoris.map((l) => <LigneAttaque key={l.id} l={l} mode={l.genre === 'Attaque' ? modeAttaque : 'normal'} onClick={() => setOuvert({ ligne: l })} />)}
          {favoris.length === 0 && <p className="doux">Rien d’épinglé. Épingle tes sorts préparés dans Sorts et tes armes équipées dans le Sac pour les retrouver ici.</p>}
          <LegendeCouts />
        </Carte>

        <Carte titre="Ressources">
          {/* Retour JeanPhi du 2026-12-18 : les dés de vie en tête de liste. */}
          {/* Lot 9 : une ligne par type de dé en multiclassage (d8, d10). */}
          {ddv.groupes.map((g) => (
            <div className="ressource" key={g.faces}>
              <span><b>Dés de vie (d{g.faces})</b><small>À dépenser au repos court</small></span>
              <Pastilles libelle={`Dés de vie (d${g.faces})`} total={g.total} restants={g.restants} couleur="soin" />
            </div>
          ))}
          {emp.filter((e) => e.total > 0).map((e) => <PastillesSort key={`${e.niveau}${e.pacte ? 'p' : ''}`} niveau={e.niveau} total={e.total} restants={e.restants} pacte={e.pacte} />)}
          {res.map((r) => (
            <button className="ressource" key={r.id} onClick={() => setOuvert(estConduitDivin(r.id) ? { conduit: r.id } : { capacite: r.id })}>
              <span><b>{r.nom}</b><small>{rappelCapacite(p, r) ?? rechargeTexte(r)}</small></span>
              <Pastilles libelle={r.nom} total={r.total} restants={r.restants} />
            </button>
          ))}
          <button className="ressource" onClick={() => setOuvert('inspiration')}>
            <span><b>Inspiration héroïque</b><small>{p.inspiration ? 'Relance un d20' : 'Le MJ te la donne'}</small></span>
            <EtoileInspiration disponible={p.inspiration} taille={24} />
          </button>
        </Carte>
      </main>

      {ouvert === 'ca' && <FeuilleCA onFermer={fermer} />}
      <Suspense fallback={null}>
        {typeof ouvert === 'object' && ouvert && 'conduit' in ouvert && <FeuilleConduit id={ouvert.conduit} onFermer={fermer} />}
        {ouvert === 'inspiration' && <FeuilleInspiration onFermer={fermer} />}
        {ouvert === 'etats' && <FeuilleAjouterEtat onFermer={fermer} />}
        {ouvert === 'concentration' && <FeuilleConcentration onFermer={fermer} />}
        {ouvert && typeof ouvert === 'object' && 'resistance' in ouvert && <FeuilleResistance degats={ouvert.resistance} onFermer={fermer} />}
        {ouvert && typeof ouvert === 'object' && 'etat' in ouvert && <FeuilleEtat id={ouvert.etat} onFermer={fermer} />}
        {ouvert && typeof ouvert === 'object' && 'capacite' in ouvert && <FeuilleCapacite id={ouvert.capacite} onFermer={fermer} />}
      </Suspense>
      {ouvert === 'ini' && <FeuilleInitiative onFermer={fermer} />}
      {ouvert === 'vit' && <FeuilleVitesse onFermer={fermer} />}
      {(ouvert === 'degats' || ouvert === 'soins') && <FeuillePV mode={ouvert} onFermer={fermer} />}
      {ouvert && typeof ouvert === 'object' && 'ligne' in ouvert && <FeuilleAttaque ligne={ouvert.ligne} onFermer={fermer} />}
    </>
  )
}

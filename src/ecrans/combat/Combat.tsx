import { lazy, Suspense, useState } from 'react'
import { Bandeau, Bouton, Carte, Pastilles, Tuile } from '../../composants/ui'
import { useModifier, usePerso, lancer } from '../../etat/magasin'
import { sort as sortRef } from '../../referentiel'
import { attaques, type LigneAttaque as TypeLigne } from '../../regles/combat'
import { EtoileInspiration, JaugePV, LegendeCouts, LigneAttaque, PastillesSort, PuceEtat } from '../../composants/jeu'
import { classeArmure, initiative, jetContreLaMort, pvMax } from '../../regles/defense'
import { alertes, formatMetres, vitesse } from '../../regles/inventaire'
import { signe } from '../../regles/caracteristiques'
import { emplacements } from '../../regles/sorts'
import { desDeVie, ressources } from '../../regles/repos'
import { rappelCapacite, rechargeTexte } from '../../regles/capacites'
const FeuilleCapacite = lazy(() => import('./FeuilleCapacite').then((m) => ({ default: m.FeuilleCapacite })))
const FeuilleInspiration = lazy(() => import('./FeuilleCapacite').then((m) => ({ default: m.FeuilleInspiration })))
const FeuilleConduit = lazy(() => import('./FeuilleConduit').then((m) => ({ default: m.FeuilleConduit })))
import { EnTete } from '../../composants/EnTete'
import { FeuilleAttaque } from './FeuilleAttaque'
import { FeuilleCA } from './FeuilleCA'
import { FeuilleInitiative } from './FeuilleInitiative'
import { FeuillePV } from './FeuillePV'
import { FeuilleVitesse } from './FeuilleVitesse'

type Ouvert = null | 'ca' | 'ini' | 'vit' | 'degats' | 'soins' | 'conduit' | 'inspiration' | { capacite: string } | { ligne: TypeLigne }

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

  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {al.map((a) => <Bandeau key={a.id} titre={a.titre} texte={a.texte} action="Voir le sac" onAction={versSac} />)}
        <Carte>
          <JaugePV actuels={p.pv.actuels} max={max} temporaires={p.pv.temporaires} onClick={() => setOuvert('degats')} />
          <div className="grille-2 espace-haut">
            <Bouton variante="danger" icone="moins" onClick={() => setOuvert('degats')}>Dégâts</Bouton>
            <Bouton variante="soin" icone="ajout" onClick={() => setOuvert('soins')}>Soins</Bouton>
          </div>
          {conc && (
            <div className="puces espace-haut">
              <PuceEtat concentration libelle={`Concentration : ${conc.nom}`} />
              <button className="lien" onClick={() => modifier((q) => ({ ...q, concentration: null }))}>Arrêter</button>
            </div>
          )}
        </Carte>

        {p.pv.actuels === 0 && (
          <Carte titre="Jets contre la mort" droite="10 ou plus = réussite">
            <div className="mort">
              <span>Réussites <Pastilles libelle="Réussites" total={3} restants={p.jetsContreLaMort.reussites} couleur="soin" /></span>
              <span>Échecs <Pastilles libelle="Échecs" total={3} restants={p.jetsContreLaMort.echecs} couleur="or" /></span>
            </div>
            <Bouton variante="plein" large icone="d20" onClick={() => modifier((q) => { const r = jetContreLaMort(q, lancer(20)); return { ...q, pv: r.pv, jetsContreLaMort: r.jetsContreLaMort } })}>
              Lancer un jet contre la mort
            </Bouton>
            {p.jetsContreLaMort.echecs >= 3 && <p className="doux">Trois échecs : ton personnage meurt. Un soin magique ou une résurrection reste possible.</p>}
          </Carte>
        )}

        <div className="grille-3">
          <Tuile libelle="CA" valeur={classeArmure(p).total} onClick={() => setOuvert('ca')} />
          <Tuile libelle="Initiative" valeur={signe(initiative(p).total)} onClick={() => setOuvert('ini')} />
          <Tuile libelle="Vitesse" valeur={formatMetres(v.metres)} alerte={v.metres < 9} onClick={() => setOuvert('vit')} />
        </div>

        <Carte titre="Attaques" droite="Toucher pour lancer">
          {favoris.map((l) => <LigneAttaque key={l.id} l={l} onClick={() => setOuvert({ ligne: l })} />)}
          {favoris.length === 0 && <p className="doux">Rien d’épinglé. Épingle tes sorts préparés dans Sorts et tes armes équipées dans le Sac pour les retrouver ici.</p>}
          <LegendeCouts />
        </Carte>

        <Carte titre="Ressources">
          {emp.map((e) => <PastillesSort key={e.niveau} niveau={e.niveau} total={e.total} restants={e.restants} />)}
          {res.map((r) => (
            <button className="ressource" key={r.id} onClick={() => setOuvert(r.id === 'conduit-divin' ? 'conduit' : { capacite: r.id })}>
              <span><b>{r.nom}</b><small>{rappelCapacite(p, r) ?? rechargeTexte(r)}</small></span>
              <Pastilles libelle={r.nom} total={r.total} restants={r.restants} />
            </button>
          ))}
          <button className="ressource" onClick={() => setOuvert('inspiration')}>
            <span><b>Inspiration héroïque</b><small>{p.inspiration ? 'Relance un d20' : 'Le MJ te la donne'}</small></span>
            <EtoileInspiration disponible={p.inspiration} taille={24} />
          </button>
          <div className="ressource">
            <span><b>Dés de vie (d{ddv.faces})</b><small>À dépenser au repos court</small></span>
            <Pastilles libelle="Dés de vie" total={ddv.total} restants={ddv.restants} couleur="soin" />
          </div>
        </Carte>
      </main>

      {ouvert === 'ca' && <FeuilleCA onFermer={fermer} />}
      <Suspense fallback={null}>
        {ouvert === 'conduit' && <FeuilleConduit onFermer={fermer} />}
        {ouvert === 'inspiration' && <FeuilleInspiration onFermer={fermer} />}
        {ouvert && typeof ouvert === 'object' && 'capacite' in ouvert && <FeuilleCapacite id={ouvert.capacite} onFermer={fermer} />}
      </Suspense>
      {ouvert === 'ini' && <FeuilleInitiative onFermer={fermer} />}
      {ouvert === 'vit' && <FeuilleVitesse onFermer={fermer} />}
      {(ouvert === 'degats' || ouvert === 'soins') && <FeuillePV mode={ouvert} onFermer={fermer} />}
      {ouvert && typeof ouvert === 'object' && 'ligne' in ouvert && <FeuilleAttaque ligne={ouvert.ligne} onFermer={fermer} />}
    </>
  )
}

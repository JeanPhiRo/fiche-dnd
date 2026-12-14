import { useState } from 'react'
import { Bandeau, Bouton, Carte, Feuille, Ligne, Pastilles, Tuile } from '../composants/ui'
import { useModifier, usePerso, lancer } from '../etat/magasin'
import { sort as sortRef } from '../referentiel'
import { attaques, type LigneAttaque } from '../regles/combat'
import { classeArmure, initiative, jetContreLaMort, pvMax } from '../regles/defense'
import { alertes, formatMetres, vitesse } from '../regles/inventaire'
import { signe } from '../regles/caracteristiques'
import { emplacements } from '../regles/sorts'
import { conduitDivin, desDeVie } from '../regles/repos'
import { EnTete } from './EnTete'
import { FeuilleAttaque, FeuilleCA, FeuilleConduit, FeuilleInitiative, FeuillePV, FeuilleVitesse } from './feuilles'

type Ouvert = null | 'ca' | 'ini' | 'vit' | 'degats' | 'soins' | 'tout' | 'conduit' | { ligne: LigneAttaque }

function LigneAtt({ l, onClick }: { l: LigneAttaque; onClick: () => void }) {
  return (
    <Ligne icone={l.sort ? (l.typeDegats === 'radiants' || l.typeDegats === 'feu' ? 'flamme' : 'etincelle') : 'epee'} cout={l.cout} onClick={onClick}
      titre={<>{l.nom}<span className="badge">{l.badge}</span></>} sous={l.sous}
      droite={<><span className="chiffre-m">{l.annonce}</span><small>{l.degats ? `${l.degats}${l.sort && l.typeDegats ? ` ${l.typeDegats.replace(/s$/, '')}` : ''}` : 'voir le sort'}</small></>} />
  )
}

export function Combat({ versSac }: { versSac: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<Ouvert>(null)
  const fermer = () => setOuvert(null)
  const max = pvMax(p)
  const v = vitesse(p)
  const { favoris, autres } = attaques(p)
  const emp = emplacements(p)
  const cd = conduitDivin(p)
  const ddv = desDeVie(p)
  const al = alertes(p)
  const conc = p.concentration ? sortRef(p.concentration) : null

  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {al.map((a) => <Bandeau key={a.id} titre={a.titre} texte={a.texte} action="Voir le sac" onAction={versSac} />)}
        <Carte>
          <button className="pv" onClick={() => setOuvert('degats')} aria-label={`Points de vie : ${p.pv.actuels} sur ${max}. Toucher pour modifier`}>
            <span className="pv-tete"><span className="etiquette">Points de vie</span>{p.pv.temporaires > 0 && <span className="badge badge-arcane">+{p.pv.temporaires} temporaires</span>}</span>
            <span className="pv-chiffres"><span className="chiffre-xl">{p.pv.actuels}</span><span className="chiffre-m doux">/ {max}</span></span>
            <span className="jauge">
              <span style={{ width: `${(Math.min(p.pv.actuels, max) / (max + p.pv.temporaires)) * 100}%`, background: p.pv.actuels <= max / 4 ? 'var(--danger)' : 'var(--soin)' }} />
              {p.pv.temporaires > 0 && <span style={{ width: `${(p.pv.temporaires / (max + p.pv.temporaires)) * 100}%`, background: 'var(--arcane)' }} />}
            </span>
          </button>
          <div className="grille-2 espace-haut">
            <Bouton variante="danger" icone="moins" onClick={() => setOuvert('degats')}>Dégâts</Bouton>
            <Bouton variante="soin" icone="ajout" onClick={() => setOuvert('soins')}>Soins</Bouton>
          </div>
          {conc && (
            <div className="puces espace-haut">
              <span className="puce puce-arcane">Concentration : {conc.nom}</span>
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
          {favoris.map((l) => <LigneAtt key={l.id} l={l} onClick={() => setOuvert({ ligne: l })} />)}
          <button className="lien" onClick={() => setOuvert('tout')}>Tout voir et épingler ({favoris.length + autres.length})</button>
          <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
        </Carte>

        <Carte titre="Ressources">
          {emp.map((e) => (
            <div className="ressource" key={e.niveau}>
              <span><b>Emplacements niv. {e.niveau}</b><small>Repos long</small></span>
              <Pastilles libelle={`Emplacements niveau ${e.niveau}`} total={e.total} restants={e.restants} couleur="arcane"
                onChange={(r) => modifier((q) => ({ ...q, emplacementsDepenses: { ...q.emplacementsDepenses, [e.niveau]: e.total - r } }))} />
            </div>
          ))}
          {cd.total > 0 && (
            <div className="ressource">
              <button className="ressource-lien" onClick={() => setOuvert('conduit')}><b>Conduit divin</b><small>Toucher pour voir et utiliser</small></button>
              <Pastilles libelle="Conduit divin" total={cd.total} restants={cd.restants}
                onChange={(r) => modifier((q) => ({ ...q, ressources: { ...q.ressources, 'conduit-divin': cd.total - r } }))} />
            </div>
          )}
          <div className="ressource">
            <span><b>Dés de vie (d{ddv.faces})</b><small>À dépenser au repos court</small></span>
            <Pastilles libelle="Dés de vie" total={ddv.total} restants={ddv.restants} couleur="soin" />
          </div>
        </Carte>
      </main>

      {ouvert === 'ca' && <FeuilleCA onFermer={fermer} />}
      {ouvert === 'conduit' && <FeuilleConduit onFermer={fermer} />}
      {ouvert === 'ini' && <FeuilleInitiative onFermer={fermer} />}
      {ouvert === 'vit' && <FeuilleVitesse onFermer={fermer} />}
      {(ouvert === 'degats' || ouvert === 'soins') && <FeuillePV mode={ouvert} onFermer={fermer} />}
      {ouvert === 'tout' && (
        <Feuille titre="Toutes les attaques" sousTitre="Épingle une ligne pour la garder sur l’écran Combat." onFermer={fermer}>
          {[...favoris, ...autres].map((l) => {
            const epingle = p.favoris.epingles.includes(l.id)
            return (
              <div className="avec-epingle" key={l.id}>
                <LigneAtt l={l} onClick={() => setOuvert({ ligne: l })} />
                <button className={`rond${epingle ? ' actif' : ''}`} aria-pressed={epingle} aria-label={epingle ? `Désépingler ${l.nom}` : `Épingler ${l.nom}`}
                  onClick={() => modifier((q) => ({ ...q, favoris: { ...q.favoris, epingles: epingle ? q.favoris.epingles.filter((x) => x !== l.id) : [...q.favoris.epingles, l.id] } }))}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={epingle ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" /></svg>
                </button>
              </div>
            )
          })}
        </Feuille>
      )}
      {ouvert && typeof ouvert === 'object' && <FeuilleAttaque ligne={ouvert.ligne} onFermer={fermer} />}
    </>
  )
}

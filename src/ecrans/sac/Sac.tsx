import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Bandeau, Bascule, Bouton, Calcul, Carte, Compteur, Feuille, Ligne, Segmente } from '../../composants/ui'
import { useModifier, usePerso } from '../../etat/magasin'
import { arme as armeRef, armure as armureRef } from '../../referentiel'
import type { Personnage } from '../../donnees/personnage'
import { basculerEpingle, ligneArme, rangerObjet, ligneMainsNues, MAINS_NUES } from '../../regles/combat'
import { alertes, formatKg, poids, toutRegrouper } from '../../regles/inventaire'
import { EnTete } from '../../composants/EnTete'
import { Epingle } from '../../composants/Epingle'
import { Icone } from '../../composants/Icone'

// Ajouter et modifier : chargés à la première ouverture (hors démarrage).
const FeuilleAjout = lazy(() => import('./AjoutObjet').then((m) => ({ default: m.FeuilleAjout })))
const EditeurObjet = lazy(() => import('./EditeurObjet').then((m) => ({ default: m.EditeurObjet })))
const DetailMagique = lazy(() => import('./DetailMagique'))

type Objet = Personnage['objets'][number]
const PIECES = [['pp', 'platine'], ['po', 'or'], ['pe', 'électrum'], ['pa', 'argent'], ['pc', 'cuivre']] as const
const CATEGORIE: Record<string, string> = { legere: 'Armure légère', intermediaire: 'Armure intermédiaire', lourde: 'Armure lourde', bouclier: 'Bouclier' }

function description(p: Personnage, o: Objet): string {
  const a = o.ref ? armeRef(o.ref) : undefined
  if (a) { const l = ligneArme(p, o.id, a); return `${a.distance ? 'Arme à distance' : a.portee ? 'Arme de jet' : 'Arme'} · ${l.annonce} · ${l.degats} ${a.degats.type}${a.portee ? ` · ${a.portee[0]}/${a.portee[1]} m` : ''}` }
  const r = o.ref ? armureRef(o.ref) : undefined
  if (r) return r.categorie === 'bouclier' ? `Bouclier · +${r.ca} CA` : `${CATEGORIE[r.categorie]} · CA ${r.ca}${r.discretionDesavantage ? ' · Discrétion désavantage' : ''}`
  return ''
}

export function Sac() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<null | 'bourse' | 'ajout' | 'charge' | { objet: string } | { modifier: string }>(null)
  const fermer = () => setOuvert(null)
  // Retour JeanPhi du 2026-12-18 : sous les pièces, un choix Équipé / Dans le sac ; une seule liste à la fois.
  const [vue, setVue] = useState<'equipe' | 'sac'>('equipe')
  const [info, setInfo] = useState<string | null>(null)
  const w = poids(p)
  const mainsNues = ligneMainsNues(p)
  const surcharge = alertes(p).find((a) => a.id === 'surcharge')
  const ligneObjet = (o: Objet) => {
    const ligne = (
      <Ligne key={o.id} onClick={() => setOuvert({ objet: o.id })}
        titre={<>{o.nom}{o.quantite > 1 && <span className="doux">× {o.quantite}</span>}</>} sous={description(p, o) || undefined}
        droite={<small>{o.poidsKg * o.quantite ? formatKg(o.poidsKg * o.quantite) : '—'}</small>} />
    )
    // Arme : épingle pour la mettre sur l'écran Combat (épingler l'équipe, désépingler la range dans le sac).
    if (o.ref && armeRef(o.ref)) return <div key={o.id} className="avec-epingle">{ligne}<Epingle id={`arme:${o.id}`} nom={o.nom} /></div>
    // Retour JeanPhi du 2026-12-18 : armure, bouclier, objet : une main pour l'équiper, un sac pour le ranger, sans passer par sa feuille.
    const equipe = o.place === 'equipe'
    return (
      <div key={o.id} className="avec-epingle">{ligne}
        <button className="bascule-nu" aria-label={equipe ? `Ranger ${o.nom} dans le sac` : `Équiper ${o.nom}`} title={equipe ? 'Ranger dans le sac' : 'Équiper'}
          onClick={() => { modifier((q) => rangerObjet(q, o.id, equipe ? 'sac' : 'equipe')); setInfo(`${o.nom} : ${equipe ? 'rangé dans le sac' : 'équipé'}.`) }}>
          <Icone nom={equipe ? 'sac' : 'main'} />
        </button>
      </div>
    )
  }
  // Retour JeanPhi du 2026-12-18 : chaque liste est classée par type (armes, armures, objets).
  const typeDe = (o: Objet) => (o.ref && armeRef(o.ref) ? 'armes' : o.ref && armureRef(o.ref) ? 'armures' : 'objets')
  const TYPES = [['armes', 'Armes'], ['armures', 'Armures et boucliers'], ['objets', 'Objets']] as const
  const liste = (place: 'equipe' | 'sac', enTete?: ReactNode) => {
    const objets = p.objets.filter((o) => o.place === place).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
    return TYPES.map(([t, titre]) => {
      const du = objets.filter((o) => typeDe(o) === t)
      const debut = t === 'armes' ? enTete : null
      if (!du.length && !debut) return null
      return <div key={t} className="groupe-sac"><h3 className="etiquette">{titre}</h3>{debut}{du.map(ligneObjet)}</div>
    })
  }
  const objet = ouvert && typeof ouvert === 'object' && 'objet' in ouvert ? p.objets.find((o) => o.id === ouvert.objet) : undefined
  const aModifier = ouvert && typeof ouvert === 'object' && 'modifier' in ouvert ? p.objets.find((o) => o.id === ouvert.modifier) : undefined
  const changerObjet = (id: string, f: (o: Objet) => Objet | null) =>
    modifier((q) => ({ ...q, objets: q.objets.flatMap((o) => (o.id === id ? [f(o)].filter((x) => !!x) : [o])) }))

  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {surcharge && <Bandeau titre={surcharge.titre} texte={surcharge.texte} action="Pourquoi cette limite ?" onAction={() => setOuvert('charge')} />}
        <Carte>
          <button className="pv" onClick={() => setOuvert('charge')}>
            <span className="pv-tete"><span className="etiquette">Charge</span></span>
            <span className="pv-chiffres"><span className="chiffre-l">{w.total.toLocaleString('fr-BE')}</span><span className="chiffre-m doux">/ {formatKg(w.capacite)}</span></span>
            <span className="jauge"><span style={{ width: `${Math.min(100, (w.total / w.capacite) * 100)}%`, background: w.surcharge ? 'var(--alerte)' : 'var(--or)' }} /></span>
          </button>
        </Carte>
        <button className="bourse" onClick={() => setOuvert('bourse')}>
          {PIECES.map(([k, nom]) => (
            <span key={k} className={`piece piece-${k}`}><span className="chiffre-m">{p.bourse[k]}</span><b>{k}</b><small>{nom}</small></span>
          ))}
        </button>
        <Segmente libelle="Liste d’objets" valeur={vue} onChange={(v) => { setVue(v); setInfo(null) }} options={[
          { id: 'equipe', libelle: <>Équipé<span className="segmente-detail">{formatKg(w.equipe)}</span></> },
          { id: 'sac', libelle: <>Dans le sac<span className="segmente-detail">{formatKg(w.sac)}</span></> },
        ]} />
        {info && <div className="info-ligne" role="status"><span>{info}</span></div>}
        {vue === 'equipe' ? (
          <Carte>
            {/* Moine : l'attaque à mains nues (Arts martiaux) s'épingle comme une arme. */}
            {liste('equipe', mainsNues && <div className="avec-epingle"><Ligne titre="Mains nues" sous={`Arts martiaux · ${mainsNues.degats} ${mainsNues.typeDegats}`} /><Epingle id={MAINS_NUES} nom="Mains nues" /></div>)}
            {!mainsNues && !p.objets.some((o) => o.place === 'equipe') && <p className="doux">Rien d’équipé.</p>}
          </Carte>
        ) : (
          <Carte>
            {liste('sac')}
            {!p.objets.some((o) => o.place === 'sac') && <p className="doux">Ton sac est vide.</p>}
          </Carte>
        )}
        <Bouton large icone="ajout" onClick={() => setOuvert('ajout')}>Ajouter un objet</Bouton>
      </main>

      {ouvert === 'charge' && (
        <Feuille titre="Charge" onFermer={fermer}>
          <Calcul lignes={[{ libelle: 'Équipé', valeur: formatKg(w.equipe) }, { libelle: 'Dans le sac', valeur: formatKg(w.sac) }, { libelle: 'Total', valeur: formatKg(w.total) }]}
            total={{ libelle: 'Maximum (Force × 7,5)', valeur: formatKg(w.capacite) }} />
          <p className="doux">Au-delà du maximum, ta vitesse tombe à 1,50 m tant que tu ne t’allèges pas (règle du SRD sur la capacité de charge).</p>
        </Feuille>
      )}
      {ouvert === 'bourse' && (
        <Feuille titre="Bourse" sousTitre={<>1 po = 10 pa = 100 pc<br />1 pp = 10 po<br />1 pe = 5 pa</>} onFermer={fermer} pied={<Bouton variante="plein" large onClick={fermer}>Terminé</Bouton>}>
          {PIECES.map(([k, nom]) => (
            <label key={k} className="champ-ligne">
              <span><b>{k}</b> <span className="doux">{nom}</span></span>
              <input className="saisie saisie-courte" inputMode="numeric" value={p.bourse[k]} aria-label={`Pièces de ${nom}`}
                onChange={(e) => { const v = Number(e.target.value.replace(/\D/g, '')) || 0; modifier((q) => ({ ...q, bourse: { ...q.bourse, [k]: v } })) }} />
            </label>
          ))}
          <Bouton large onClick={() => modifier((q) => ({ ...q, bourse: toutRegrouper(q.bourse) }))}>Tout regrouper</Bouton>
        </Feuille>
      )}
      {objet && (
        <Feuille titre={objet.nom} sousTitre={description(p, objet) || 'Objet'} onFermer={fermer}
          actions={objet.ref && armeRef(objet.ref) ? (
            <Bascule nu actif={p.favoris.epingles.includes(`arme:${objet.id}`)} icone="epingle" libelleActif="Désépingler de l’écran Combat"
              libelleInactif="Épingler sur l’écran Combat" onClick={() => modifier((q) => basculerEpingle(q, `arme:${objet.id}`))} />
          ) : undefined}
          pied={<div className="grille-2"><Bouton variante="danger" onClick={() => { changerObjet(objet.id, () => null); fermer() }}>Retirer du sac</Bouton>
            <Bouton icone="crayon" onClick={() => setOuvert({ modifier: objet.id })}>Modifier</Bouton></div>}>
          <Segmente libelle="Où le ranger" valeur={objet.place} onChange={(place) => modifier((q) => rangerObjet(q, objet.id, place))}
            options={[{ id: 'equipe', libelle: 'Équipé' }, { id: 'sac', libelle: 'Dans le sac' }]} />
          <div className="champ-ligne"><span>Quantité</span><Compteur libelle="Quantité" valeur={objet.quantite} min={1} onChange={(n) => changerObjet(objet.id, (o) => ({ ...o, quantite: n }))} /></div>
          <div className="champ-ligne"><span>Poids</span><span>{formatKg(objet.poidsKg)} l’unité</span></div>
          {objet.ref && armureRef(objet.ref) && <p className="doux">Équipée, elle compte dans ta CA. Dans le sac, elle ne compte plus.</p>}
          {objet.ref && armeRef(objet.ref) && <p className="doux">Équipée, elle est épinglée sur l’écran Combat. Dans le sac, elle n’y est plus. L’épingle fait la même chose.</p>}
          {objet.prix && <div className="champ-ligne"><span>Prix</span><span>{objet.prix}</span></div>}
          {objet.description && <div className="texte-regle">{objet.description}</div>}
          {(objet.magie || objet.objetMagique) && <Suspense fallback={null}><DetailMagique o={objet} /></Suspense>}
        </Feuille>
      )}
      <Suspense fallback={null}>
        {ouvert === 'ajout' && <FeuilleAjout place={vue} onFermer={fermer} />}
        {aModifier && <EditeurObjet depart={{ objet: aModifier }} onFermer={() => setOuvert({ objet: aModifier.id })} />}
      </Suspense>
    </>
  )
}

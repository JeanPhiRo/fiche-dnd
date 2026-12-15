import { useEffect, useState } from 'react'
import { Bandeau, Bascule, Bouton, Calcul, Carte, Compteur, Feuille, Ligne, Segmente } from '../../composants/ui'
import { useModifier, usePerso } from '../../etat/magasin'
import { arme as armeRef, armes, armure as armureRef, armures, chargerEquipement } from '../../referentiel'
import type { Objet as ObjetSrd } from '../../referentiel/schemas'
import type { Personnage } from '../../donnees/personnage'
import { basculerEpingle, ligneArme } from '../../regles/combat'
import { alertes, formatKg, poids } from '../../regles/inventaire'
import { EnTete } from '../../composants/EnTete'
import { Epingle } from '../../composants/Epingle'

type Objet = Personnage['objets'][number]
const PIECES = [['pp', 'platine'], ['po', 'or'], ['pe', 'électrum'], ['pa', 'argent'], ['pc', 'cuivre']] as const
const kg = (t: string) => Number(t.replace(',', '.').replace(/[^\d.]/g, '')) || 0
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
  const [ouvert, setOuvert] = useState<null | 'bourse' | 'ajout' | 'charge' | { objet: string }>(null)
  const fermer = () => setOuvert(null)
  const w = poids(p)
  const surcharge = alertes(p).find((a) => a.id === 'surcharge')
  const liste = (place: 'equipe' | 'sac') =>
    p.objets.filter((o) => o.place === place).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((o) => {
      const ligne = (
        <Ligne key={o.id} onClick={() => setOuvert({ objet: o.id })}
          titre={<>{o.nom}{o.quantite > 1 && <span className="doux">× {o.quantite}</span>}</>} sous={description(p, o) || undefined}
          droite={<small>{o.poidsKg * o.quantite ? formatKg(o.poidsKg * o.quantite) : '—'}</small>} />
      )
      // Arme équipée : épingle pour la garder sur l'écran Combat.
      return place === 'equipe' && o.ref && armeRef(o.ref)
        ? <div key={o.id} className="avec-epingle">{ligne}<Epingle id={`arme:${o.id}`} nom={o.nom} /></div>
        : ligne
    })
  const objet = ouvert && typeof ouvert === 'object' ? p.objets.find((o) => o.id === ouvert.objet) : undefined
  const changerObjet = (id: string, f: (o: Objet) => Objet | null) =>
    modifier((q) => ({ ...q, objets: q.objets.flatMap((o) => (o.id === id ? [f(o)].filter((x) => !!x) : [o])) }))

  return (
    <>
      <EnTete sous={`Tout ce que porte ${p.nom}`} />
      <main className="contenu pile">
        {surcharge && <Bandeau titre={surcharge.titre} texte={surcharge.texte} action="Pourquoi cette limite ?" onAction={() => setOuvert('charge')} />}
        <Carte>
          <button className="pv" onClick={() => setOuvert('charge')}>
            <span className="pv-tete"><span className="etiquette">Charge</span></span>
            <span className="pv-chiffres"><span className="chiffre-l">{w.total.toLocaleString('fr-BE')}</span><span className="chiffre-m doux">/ {formatKg(w.capacite)}</span></span>
            <span className="jauge"><span style={{ width: `${Math.min(100, (w.total / w.capacite) * 100)}%`, background: w.surcharge ? 'var(--alerte)' : 'var(--or)' }} /></span>
          </button>
        </Carte>
        <button className="bourse" onClick={() => setOuvert('bourse')} aria-label="Bourse, toucher pour modifier">
          {PIECES.map(([k, nom]) => (
            <span key={k} className={`piece piece-${k}`}><span className="chiffre-m">{p.bourse[k]}</span><b>{k}</b><small>{nom}</small></span>
          ))}
        </button>
        <Carte titre="Équipé" droite={formatKg(w.equipe)}>{liste('equipe')}</Carte>
        <Carte titre="Dans le sac" droite={formatKg(w.sac)}>{liste('sac')}</Carte>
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
        <Feuille titre="Bourse" sousTitre="1 po = 10 pa = 100 pc · 1 pp = 10 po · 1 pe = 5 pa" onFermer={fermer} pied={<Bouton variante="plein" large onClick={fermer}>Terminé</Bouton>}>
          {PIECES.map(([k, nom]) => (
            <label key={k} className="champ-ligne">
              <span><b>{k}</b> <span className="doux">{nom}</span></span>
              <input className="saisie saisie-courte" inputMode="numeric" value={p.bourse[k]} aria-label={`Pièces de ${nom}`}
                onChange={(e) => { const v = Number(e.target.value.replace(/\D/g, '')) || 0; modifier((q) => ({ ...q, bourse: { ...q.bourse, [k]: v } })) }} />
            </label>
          ))}
        </Feuille>
      )}
      {objet && (
        <Feuille titre={objet.nom} sousTitre={description(p, objet) || 'Objet'} onFermer={fermer}
          actions={objet.ref && armeRef(objet.ref) && objet.place === 'equipe' ? (
            <Bascule nu actif={p.favoris.epingles.includes(`arme:${objet.id}`)} icone="epingle" libelleActif="Désépingler de l’écran Combat"
              libelleInactif="Épingler sur l’écran Combat" onClick={() => modifier((q) => basculerEpingle(q, `arme:${objet.id}`))} />
          ) : undefined}
          pied={<Bouton variante="danger" onClick={() => { changerObjet(objet.id, () => null); fermer() }}>Retirer du sac</Bouton>}>
          <Segmente libelle="Où le ranger" valeur={objet.place} onChange={(place) => changerObjet(objet.id, (o) => ({ ...o, place }))}
            options={[{ id: 'equipe', libelle: 'Équipé' }, { id: 'sac', libelle: 'Dans le sac' }]} />
          <div className="champ-ligne"><span>Quantité</span><Compteur libelle="Quantité" valeur={objet.quantite} min={1} onChange={(n) => changerObjet(objet.id, (o) => ({ ...o, quantite: n }))} /></div>
          <div className="champ-ligne"><span>Poids</span><span>{formatKg(objet.poidsKg)} l’unité</span></div>
          {objet.ref && armureRef(objet.ref) && <p className="doux">Équipée, elle compte dans ta CA. Dans le sac, elle ne compte plus.</p>}
          {objet.ref && armeRef(objet.ref) && <p className="doux">Équipée, elle apparaît dans la carte Attaques de l’écran Combat.</p>}
        </Feuille>
      )}
      {ouvert === 'ajout' && <FeuilleAjout onFermer={fermer} />}
    </>
  )
}

function FeuilleAjout({ onFermer }: { onFermer: () => void }) {
  const modifier = useModifier()
  const [q, setQ] = useState('')
  const [libre, setLibre] = useState({ nom: '', poids: '' })
  const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  // Outils et matériel d'aventurier : catalogue chargé à l'ouverture de la feuille (hors démarrage).
  const [catalogue, setCatalogue] = useState<ObjetSrd[]>([])
  useEffect(() => { void chargerEquipement().then(setCatalogue) }, [])
  const trouve = [...armes.map((a) => ({ id: a.id, nom: a.nom, sous: `Arme · ${a.degats.de} ${a.degats.type}`, poids: kg(a.poids) })),
    ...armures.map((a) => ({ id: a.id, nom: a.nom, sous: `${CATEGORIE[a.categorie]} · ${a.categorie === 'bouclier' ? `+${a.ca}` : `CA ${a.ca}`}`, poids: kg(a.poids) })),
    ...catalogue.flatMap((o) => (o.type === 'monture' ? [] : [{ id: o.id, nom: o.nom, sous: o.type === 'outil' ? 'Outil' : o.contenu ? 'Paquetage (ajouté en un seul objet)' : 'Matériel', poids: o.poidsKg ?? 0 }]))]
    .filter((x) => q.length > 1 && norm(x.nom).includes(norm(q))).slice(0, 12)
  const ajouter = (o: Omit<Objet, 'id' | 'quantite' | 'place'>) => {
    modifier((p) => ({ ...p, objets: [...p.objets, { ...o, id: `o_${crypto.randomUUID().slice(0, 8)}`, quantite: 1, place: 'sac' }] }))
    onFermer()
  }
  return (
    <Feuille titre="Ajouter un objet" sousTitre="Armes, armures, outils et matériel du SRD, ou un objet libre" onFermer={onFermer}>
      <input className="saisie" placeholder="Chercher : épée, corde, torche…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher dans le SRD" autoFocus />
      {trouve.map((x) => <Ligne key={x.id} titre={x.nom} sous={x.sous} droite={<small>{formatKg(x.poids)}</small>} onClick={() => ajouter({ ref: x.id, nom: x.nom, poidsKg: x.poids })} />)}
      {q.length > 1 && trouve.length === 0 && <p className="doux">Rien dans le SRD. Ajoute-le en objet libre ci-dessous.</p>}
      <h3 className="sous-titre">Objet libre</h3>
      <input className="saisie" placeholder="Nom (ex. corde de chanvre)" value={libre.nom} onChange={(e) => setLibre({ ...libre, nom: e.target.value })} aria-label="Nom de l’objet" />
      <input className="saisie" inputMode="decimal" placeholder="Poids en kg (ex. 5)" value={libre.poids} onChange={(e) => setLibre({ ...libre, poids: e.target.value })} aria-label="Poids en kilos" />
      <Bouton variante="plein" large desactive={!libre.nom.trim()} onClick={() => ajouter({ ref: null, nom: libre.nom.trim(), poidsKg: kg(libre.poids) })}>Ajouter au sac</Bouton>
    </Feuille>
  )
}

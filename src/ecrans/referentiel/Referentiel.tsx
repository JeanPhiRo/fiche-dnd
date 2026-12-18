// Page cachée « Référentiel » (adresse …/#referentiel) : tout ce que l'app sait du SRD 5.2.1 FR,
// famille par famille, avec une recherche, une fiche par élément et les tables de classe 1-20.
// Sert à vérifier l'extraction à chaque lot ; chargée seulement si on ouvre cette adresse.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { SousEcran } from '../../composants/EnTete'
import { ListeDeroulante } from '../../composants/formulaires'
import { Carte, Feuille, Ligne } from '../../composants/ui'
import { useTexte } from '../../composants/TexteRegle'
import { misEnForme } from '../../composants/TexteMisEnForme'
import {
  armes, armures, chargerEquipement, classes, chargerEtats, competences, dons, especes, historiques, type EtatSrd, langues, sorts, sousClasses, texteSort,
  type FamilleTextes,
} from '../../referentiel'
import type { Aptitude, Classe, Effet, LigneEquipement, Objet, TexteSort } from '../../referentiel/schemas'
import './referentiel.css'

const CARAC: Record<string, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }
const NIVEAU_SORT = (n: number) => (n === 0 ? 'Sort mineur' : `Niveau ${n}`)
const prix = (p: { valeur: number; piece: string } | null | undefined) => (p ? `${p.valeur.toLocaleString('fr-BE')} ${p.piece}` : 'variable')
const kg = (n: number | null | undefined) => (n == null ? 'variable' : n === 0 ? '—' : `${n.toLocaleString('fr-BE')} kg`)
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// Un effet en clair : ce que l'app saura appliquer.
export function decrireEffet(e: Effet): string {
  switch (e.type) {
    case 'caracteristique': return `+${e.valeur} ${e.repartir ? 'à répartir entre' : 'à'} ${e.choix.map((c) => c.toUpperCase()).join(', ')} (max ${e.max})`
    case 'bonus': return `Bonus ${e.cible} : ${e.valeur > 0 ? '+' : ''}${e.valeur}`
    case 'maitrise': return `Maîtrise ${e.domaine}${e.valeurs ? ` : ${e.valeurs.join(', ')}` : ''}${e.choix ? ` (${e.choix} au choix${e.parmi ? ` parmi ${e.parmi.join(', ')}` : ''})` : ''}`
    case 'sort': return `Sort ${e.sort}${e.niveau ? ` dès le niveau ${e.niveau}` : ''}${e.toujoursPrepare ? ', toujours préparé' : ''}${e.gratuit ? `, gratuit 1×/${e.gratuit}` : ''}`
    case 'resistance': return `Résistance : ${e.degats}`
    case 'utilisations': {
      const n = typeof e.nombre === 'number' ? e.nombre : e.nombre === 'maitrise' ? 'bonus de maîtrise' : 'colonne' in e.nombre ? `colonne ${e.nombre.colonne}` : 'carac' in e.nombre ? `modificateur de ${e.nombre.carac}` : Object.entries(e.nombre.parNiveau).map(([k, v]) => `${v} au niv. ${k}`).join(', ')
      return `Utilisations : ${n}, rechargées au ${e.recharge}${e.reposCourt ? ` (+${e.reposCourt} au repos court)` : ''}`
    }
    case 'special': return `Calcul dédié : ${e.code}${e.valeur ? ` (${e.valeur})` : ''}${e.nombre ? ` (${e.nombre})` : ''}`
  }
}

type Element = { id: string; nom: string; sous: string; details: () => ReactNode }
type Famille = 'classes' | 'sousClasses' | 'especes' | 'historiques' | 'dons' | 'sorts' | 'armes' | 'armures' | 'equipement' | 'etats' | 'langues' | 'competences'
const FAMILLES: { id: Famille; libelle: string }[] = [
  { id: 'classes', libelle: 'Classes' }, { id: 'sousClasses', libelle: 'Sous-classes' }, { id: 'especes', libelle: 'Espèces' },
  { id: 'historiques', libelle: 'Historiques' }, { id: 'dons', libelle: 'Dons' }, { id: 'sorts', libelle: 'Sorts' },
  { id: 'armes', libelle: 'Armes' }, { id: 'armures', libelle: 'Armures' }, { id: 'equipement', libelle: 'Équipement' },
  { id: 'etats', libelle: 'États' }, { id: 'langues', libelle: 'Langues' }, { id: 'competences', libelle: 'Compétences' },
]

const Champs = ({ lignes }: { lignes: [string, ReactNode][] }) => (
  <dl className="ref-champs">{lignes.filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
)
const Effets = ({ effets }: { effets?: Effet[] }) => (effets?.length ? <ul className="ref-effets">{effets.map((e, i) => <li key={i}>{decrireEffet(e)}</li>)}</ul> : null)
function Texte({ famille, cle }: { famille: FamilleTextes; cle: string }) {
  const t = useTexte(famille, cle)
  return <div className="texte-regle">{t === undefined ? <span className="doux">Chargement…</span> : t ? misEnForme(t) : <span className="doux">Pas de texte.</span>}</div>
}
function TexteDeSort({ id }: { id: string }) {
  const [t, setT] = useState<TexteSort | null>(null)
  useEffect(() => { void texteSort(id).then((x) => setT(x ?? null)) }, [id])
  if (!t) return <p className="doux">Chargement…</p>
  return <div className="texte-regle">{misEnForme(t.texte)}{t.niveauSuperieur && misEnForme(`**Emplacement de niveau supérieur :** ${t.niveauSuperieur}`)}{t.ameliorationMineure && misEnForme(`**Amélioration de sort mineur :** ${t.ameliorationMineure}`)}</div>
}

function ligneEquipement(l: LigneEquipement, noms: Map<string, string>) {
  if ('pieces' in l) return `${l.pieces} ${l.piece}`
  if ('nom' in l) return `${l.quantite > 1 ? `${l.quantite} × ` : ''}${l.nom} (libre)`
  return `${l.quantite > 1 ? `${l.quantite} × ` : ''}${noms.get(l.ref) ?? `⚠ ${l.ref}`}${l.variante ? ` (${l.variante})` : ''}${l.precision ? ` (${l.precision})` : ''}`
}
const EquipementDepart = ({ eq, noms }: { eq: Partial<Record<string, LigneEquipement[]>>; noms: Map<string, string> }) => (
  <Champs lignes={Object.entries(eq).map(([k, ls]) => [`Option ${k}`, (ls ?? []).map((l) => ligneEquipement(l, noms)).join(', ')])} />
)

function Aptitudes({ aptitudes, prefixe }: { aptitudes: Aptitude[]; prefixe: string }) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  return (
    <div className="pile">
      {aptitudes.map((a) => (
        <div key={a.id} className="ref-aptitude">
          <button className="lien" onClick={() => setOuverte(ouverte === a.id ? null : a.id)}>Niv. {a.niveau} · {a.nom}</button>
          {a.options && <p className="doux">Options : {a.options.map((o) => o.nom).join(', ')}</p>}
          <Effets effets={[...(a.effets ?? []), ...(a.options ?? []).flatMap((o) => o.effets ?? [])]} />
          {ouverte === a.id && <Texte famille="classes" cle={`${prefixe}:${a.id}`} />}
        </div>
      ))}
    </div>
  )
}

function TableClasse({ c }: { c: Classe }) {
  const emp = Math.max(0, ...c.progression.map((r) => r.emplacements.length))
  return (
    <div className="ref-table-defile">
      <table className="ref-table">
        <thead><tr><th>Niv.</th><th>Maît.</th><th>Aptitudes</th>{c.colonnes.map((x) => <th key={x.id}>{x.nom}</th>)}{Array.from({ length: emp }, (_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
        <tbody>
          {c.progression.map((r) => (
            <tr key={r.niveau}>
              <td>{r.niveau}</td><td>+{r.maitrise}</td><td>{r.aptitudes.map((a) => a.libelle).join(', ') || '—'}</td>
              {c.colonnes.map((x) => <td key={x.id}>{r.colonnes[x.id] || '—'}</td>)}
              {Array.from({ length: emp }, (_, i) => <td key={i}>{r.emplacements[i] || '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function elements(f: Famille, equipement: Objet[], noms: Map<string, string>, etats: EtatSrd[]): Element[] {
  const v = <T,>(r: Record<string, T>) => Object.values(r)
  switch (f) {
    case 'classes': return v(classes).map((c) => ({
      id: c.id, nom: c.nom, sous: `d${c.deDeVie} · ${c.incantation ? `lanceur (${c.incantation.caracteristique.toUpperCase()})` : 'martial'}`,
      details: () => (<>
        <Champs lignes={[
          ['Caractéristique principale', c.caracteristiquePrincipale.map((x) => CARAC[x]).join(' ou ')],
          ['Dé de vie', `d${c.deDeVie}`], ['Jets de sauvegarde', c.sauvegardes.map((x) => CARAC[x]).join(', ')],
          ['Compétences', `${c.competences.nombre} parmi ${c.competences.parmi.join(', ')}`],
          ['Armes', c.maitrises.armes.join(', ')], ['Armures', c.maitrises.armures.join(', ') || 'aucune'],
          ['Incantation', c.incantation && `${CARAC[c.incantation.caracteristique]}, focaliseur ${c.incantation.focaliseur}, préparation au ${c.incantation.preparation}`],
          ['Sous-classes (niv. 3)', c.sousClasses.map((s) => sousClasses[s]?.nom ?? s).join(', ')],
        ]} />
        <h3 className="sous-titre">Équipement de départ</h3><EquipementDepart eq={c.equipement} noms={noms} />
        <h3 className="sous-titre">Table 1 à 20</h3><TableClasse c={c} />
        <h3 className="sous-titre">Aptitudes</h3><Aptitudes aptitudes={c.aptitudes} prefixe={c.id} />
      </>),
    }))
    case 'sousClasses': return v(sousClasses).map((s) => ({
      id: s.id, nom: s.nom, sous: classes[s.classe]?.nom ?? s.classe,
      details: () => (<>
        {s.sortsToujoursPrepares && <Champs lignes={Object.entries(s.sortsToujoursPrepares).map(([n, ids]) => [`Sorts toujours préparés (niv. ${n})`, ids.join(', ')])} />}
        <Aptitudes aptitudes={s.aptitudes} prefixe={s.id} />
      </>),
    }))
    case 'especes': return v(especes).map((e) => ({
      id: e.id, nom: e.nom, sous: `${e.tailles.join(' ou ')} · ${e.vitesse} m${e.visionDansLeNoir ? ` · vision dans le noir ${e.visionDansLeNoir} m` : ''}`,
      details: () => (<>
        <Champs lignes={[['Type', e.type], ['Taille', e.tailles.join(' ou ')], ['Vitesse', `${e.vitesse} m`], ['Vision dans le noir', e.visionDansLeNoir ? `${e.visionDansLeNoir} m` : 'non']]} />
        <Texte famille="origines" cle={`espece:${e.id}`} />
        {e.traits.map((t) => (
          <Carte key={t.id} titre={t.nom}>
            {t.options && <p className="doux">Options : {t.options.map((o) => o.nom).join(', ')}</p>}
            <Effets effets={[...(t.effets ?? []), ...(t.options ?? []).flatMap((o) => o.effets ?? [])]} />
            <Texte famille="origines" cle={`${e.id}:${t.id}`} />
          </Carte>
        ))}
      </>),
    }))
    case 'historiques': return v(historiques).map((h) => ({
      id: h.id, nom: h.nom, sous: `${h.caracteristiques.map((c) => c.toUpperCase()).join(', ')} · don ${dons[h.don.id]?.nom ?? h.don.id}`,
      details: () => (<>
        <Champs lignes={[
          ['Caractéristiques', h.caracteristiques.map((c) => CARAC[c]).join(', ')], ['Don d’origine', `${dons[h.don.id]?.nom ?? h.don.id}${h.don.liste ? ` (${h.don.liste})` : ''}`],
          ['Compétences', h.competences.join(', ')], ['Outil', 'ref' in h.outil ? noms.get(h.outil.ref) ?? h.outil.ref : `au choix : ${noms.get(h.outil.choix) ?? h.outil.choix}`],
        ]} />
        <EquipementDepart eq={h.equipement} noms={noms} />
        <Texte famille="origines" cle={`historique:${h.id}`} />
      </>),
    }))
    case 'dons': return v(dons).map((d) => ({
      id: d.id, nom: d.nom, sous: `${{ origine: 'Origine', general: 'Général', style: 'Style de combat', epique: 'Faveur épique' }[d.categorie]}${d.prerequis.length ? ` · ${d.prerequis.join(', ')}` : ''}`,
      details: () => (<><Champs lignes={[['Répétable', d.repetable ? 'oui' : 'non']]} /><Effets effets={d.effets} /><Texte famille="origines" cle={`don:${d.id}`} /></>),
    }))
    case 'sorts': return sorts.map((s) => ({
      id: s.id, nom: s.nom, sous: `${NIVEAU_SORT(s.niveau)} · ${s.ecole} · ${s.classes.join(', ')}`,
      details: () => (<>
        <Champs lignes={[['Incantation', s.incantation], ['Portée', s.portee], ['Composantes', s.composantes], ['Durée', s.duree],
          ['Calcul', `${s.calcul.type}${s.calcul.carac ? ` (${s.calcul.carac.toUpperCase()})` : ''}${s.calcul.degats ? ` · ${s.calcul.degats.de} ${s.calcul.degats.type}` : ''}${s.calcul.soins ? ` · soins ${s.calcul.soins.de}` : ''}${s.calcul.parNiveau ? ` · +${s.calcul.parNiveau}/niv.` : ''}`]]} />
        <TexteDeSort id={s.id} />
      </>),
    }))
    case 'armes': return armes.map((a) => ({
      id: a.id, nom: a.nom, sous: `${a.categorie === 'courante' ? 'Courante' : 'De guerre'} · ${a.degats.de} ${a.degats.type}`,
      details: () => <Champs lignes={[['Propriétés', a.proprietes.join(', ') || '—'], ['Botte', a.botte], ['Poids', a.poids], ['Prix', a.prix]]} />,
    }))
    case 'armures': return armures.map((a) => ({
      id: a.id, nom: a.nom, sous: `${a.categorie} · CA ${a.ca}`,
      details: () => <Champs lignes={[['Calcul', a.calculCa], ['Force', a.force ? String(a.force) : '—'], ['Discrétion', a.discretionDesavantage ? 'Désavantage' : '—'], ['Poids', a.poids], ['Prix', a.prix]]} />,
    }))
    case 'equipement': return equipement.map((o) => ({
      id: o.id, nom: o.nom, sous: o.type === 'monture' ? `Monture · charge ${o.chargeKg} kg · ${prix(o.prix)}` : `${o.type === 'outil' ? `Outil (${CARAC[o.caracteristique]})` : 'Matériel'} · ${kg(o.poidsKg)} · ${prix(o.prix)}`,
      details: () => (<>
        {o.type !== 'monture' && o.variantes && <Champs lignes={o.variantes.map((x) => [x.nom, `${x.quantite ? `${x.quantite} · ` : ''}${kg(x.poidsKg)} · ${prix(x.prix)}`])} />}
        {o.type === 'materiel' && o.contenu && <Champs lignes={[['Contenu', o.contenu.map((l) => ligneEquipement(l, noms)).join(', ')]]} />}
        {o.type !== 'monture' && <Texte famille="equipement" cle={`objet:${o.id}`} />}
      </>),
    }))
    case 'etats': return etats.map((e) => ({ id: e.id, nom: e.nom, sous: 'État', details: () => <div className="texte-regle">{misEnForme(e.texte)}</div> }))
    case 'langues': return langues.map((l) => ({ id: l.id, nom: l.nom, sous: l.rarete === 'courante' ? 'Courante' : 'Rare', details: () => null }))
    case 'competences': return competences.map((c) => ({ id: c.id, nom: c.nom, sous: CARAC[c.carac], details: () => <Texte famille="competences" cle={c.id} /> }))
  }
}

export default function Referentiel() {
  const [famille, setFamille] = useState<Famille>('classes')
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState<Element | null>(null)
  const [equipement, setEquipement] = useState<Objet[]>([])
  const [etats, setEtats] = useState<EtatSrd[]>([])
  useEffect(() => { void chargerEquipement().then(setEquipement); void chargerEtats().then(setEtats) }, [])
  const noms = useMemo(() => new Map([...armes, ...armures, ...equipement].map((o) => [o.id, o.nom])), [equipement])
  const liste = useMemo(() => elements(famille, equipement, noms, etats), [famille, equipement, noms, etats])
  const trouves = q.trim() ? liste.filter((e) => norm(`${e.nom} ${e.sous}`).includes(norm(q.trim()))) : liste
  return (
    <div className="app">
      <SousEcran titre="Référentiel" onRetour={() => { location.hash = '' }}>
        <p className="doux">Tout le SRD 5.2.1 FR que l’app connaît. Page cachée : <code>#referentiel</code>.</p>
        <ListeDeroulante libelle="Famille" valeur={famille} onChange={(f) => { setFamille(f); setQ('') }} options={FAMILLES} />
        <input className="saisie" placeholder="Chercher…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher dans la famille" />
        <p className="doux">{trouves.length} sur {liste.length}</p>
        <Carte>
          {trouves.map((e) => <Ligne key={e.id} titre={e.nom} sous={e.sous} onClick={() => setOuvert(e)} />)}
          {trouves.length === 0 && <p className="doux">Rien ne correspond.</p>}
        </Carte>
      </SousEcran>
      {ouvert && (
        <Feuille titre={ouvert.nom} sousTitre={<><span>{ouvert.sous}</span> · <code>{ouvert.id}</code></>} onFermer={() => setOuvert(null)}>
          <div className="pile">{ouvert.details()}</div>
        </Feuille>
      )}
    </div>
  )
}

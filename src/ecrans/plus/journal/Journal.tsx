// Lot 6a, RM34 : le journal de campagne. Notes (titre, date, récit, points clés typés) et résumé automatique.
// Analyse validée le 2026-12-19 (RM68) : une carte par campagne du personnage (en cours / terminée, niveaux),
// Consulter / Modifier / Supprimer, « Nouvelle campagne » ; le détail mène à trois écrans : Notes, Compagnons, Points clés.
import './journal.css'
import { useEffect, useState } from 'react'
import { Bouton, Carte, Compteur, Feuille, Ligne } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { SousEcran } from '../../../composants/EnTete'
import { depot, useModifier, usePerso } from '../../../etat/magasin'
import {
  libelleNiveaux, majParticipation, memeMotCle, motsCles, niveauActuel, nouveauCompagnon, nouvelleCampagne, nouvelleNote, notesTriees, participations, participationsTriees,
  quitterCampagne, rejoindreCampagne, reprendreCampagne, resume, terminerCampagne, TYPES_POINT,
  type Campagne, type Compagnon, type EntreeResume, type Note, type Participation, type PointCle, type TypePoint,
} from '../../../regles/journal'
import { EditeurCompagnon, resumeCompagnon, Vignette } from './Compagnons'

const dateLisible = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' })
const nomType = (t: TypePoint) => TYPES_POINT.find((x) => x.id === t)!.nom
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

type Ecran = { nom: 'liste' } | { nom: 'detail' | 'notes' | 'compagnons' | 'points'; id: string }
type Infos = { nom: string; description: string; enBref: string; niveauDebut: number; niveauFin: number | null }

export default function Journal() {
  const p = usePerso()
  const modifier = useModifier()
  const [toutes, setToutes] = useState<Campagne[] | null>(null)
  const [ecran, setEcran] = useState<Ecran>({ nom: 'liste' })
  const [feuille, setFeuille] = useState<null | 'nouvelle' | 'rejoindre' | { modifier: string } | { terminer: string } | { supprimer: string }>(null)
  useEffect(() => { void depot.campagnes().then(setToutes) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [ecran])
  const fermer = () => setFeuille(null)
  if (!toutes) return <SousEcran perso><p className="doux">Chargement…</p></SousEcran>

  const parId = new Map(toutes.map((c) => [c.id, c]))
  const miennes = participationsTriees(p).filter((x) => parId.has(x.id))
  const enregistrer = (c: Campagne) => { setToutes((l) => [...(l ?? []).filter((x) => x.id !== c.id), c]); void depot.enregistrerCampagne(c) }
  const changer = (id: string, f: (c: Campagne) => Campagne) => { const c = parId.get(id); if (c) enregistrer(f(c)) }

  const feuilles = (
    <>
      {feuille === 'nouvelle' && (
        <FeuilleInfos niveau={niveauActuel(p)} onFermer={fermer} onEnregistrer={(x) => {
          const c = nouvelleCampagne(x.nom, x.description, x.enBref)
          enregistrer(c)
          modifier((q) => majParticipation(rejoindreCampagne(q, c.id), c.id, { niveauDebut: x.niveauDebut }))
          fermer()
        }} />
      )}
      {feuille === 'rejoindre' && (
        <FeuilleRejoindre campagnes={toutes.filter((c) => !participations(p).some((x) => x.id === c.id))} onFermer={fermer}
          rejoindre={(id) => { modifier((q) => rejoindreCampagne(q, id)); fermer() }} />
      )}
      {feuille && typeof feuille === 'object' && 'modifier' in feuille && parId.get(feuille.modifier) && (
        <FeuilleInfos c={parId.get(feuille.modifier)} part={participations(p).find((x) => x.id === feuille.modifier)} niveau={niveauActuel(p)} onFermer={fermer} onEnregistrer={(x) => {
          changer(feuille.modifier, (c) => ({ ...c, nom: x.nom, description: x.description, enBref: x.enBref }))
          modifier((q) => majParticipation(q, feuille.modifier, { niveauDebut: x.niveauDebut, niveauFin: x.niveauFin }))
          fermer()
        }} />
      )}
      {feuille && typeof feuille === 'object' && 'terminer' in feuille && (
        <FeuilleTerminer nom={p.nom} campagne={parId.get(feuille.terminer)?.nom ?? ''} niveau={niveauActuel(p)} debut={participations(p).find((x) => x.id === feuille.terminer)?.niveauDebut ?? 1}
          onFermer={fermer} onTerminer={(n) => { modifier((q) => terminerCampagne(q, feuille.terminer, n)); fermer() }} />
      )}
      {feuille && typeof feuille === 'object' && 'supprimer' in feuille && parId.get(feuille.supprimer) && (
        <FeuilleSupprimer c={parId.get(feuille.supprimer)!} perso={p.id} onFermer={fermer} onSupprimer={async () => {
          const id = feuille.supprimer
          await depot.supprimerCampagne(id, p.id)
          modifier((q) => quitterCampagne(q, id))
          setToutes((l) => (l ?? []).filter((x) => x.id !== id))
          setEcran({ nom: 'liste' })
          fermer()
        }} />
      )}
    </>
  )

  // Une campagne supprimée ou quittée ramène à la liste.
  const ouverte = ecran.nom !== 'liste' ? parId.get(ecran.id) : undefined
  const partOuverte = ecran.nom !== 'liste' ? participations(p).find((x) => x.id === ecran.id) : undefined
  if (ecran.nom !== 'liste' && ouverte && partOuverte) {
    const c = ouverte
    const part = partOuverte
    const versDetail = () => setEcran({ nom: 'detail', id: c.id })
    if (ecran.nom === 'notes') return <EcranNotes c={c} retour={versDetail} changer={(f) => changer(c.id, f)} />
    if (ecran.nom === 'compagnons') return <EcranCompagnons c={c} retour={versDetail} changer={(f) => changer(c.id, f)} />
    if (ecran.nom === 'points') return <EcranPoints c={c} retour={versDetail} />
    const nbPoints = resume(c).reduce((s, g) => s + g.entrees.length, 0)
    return (
      <SousEcran perso titre={c.nom} sousTitre={part.niveauFin === null ? libelleNiveaux(part) : `${libelleNiveaux(part)} · terminée`} onRetour={() => setEcran({ nom: 'liste' })}>
        <div className="pile">
          <Carte className="carte-infos-campagne">
            <h3 className="sous-titre">Description</h3>
            <p className={c.description ? 'recit' : 'doux'}>{c.description || 'Pas encore de description.'}</p>
            <h3 className="sous-titre">En bref</h3>
            <p className={c.enBref ? 'recit' : 'doux'}>{c.enBref || 'Pas encore de résumé.'}</p>
          </Carte>
          <div className="grille-2">
            <Bouton icone="crayon" onClick={() => setFeuille({ modifier: c.id })}>Modifier</Bouton>
            {part.niveauFin === null
              ? <Bouton onClick={() => setFeuille({ terminer: c.id })}>Clôturer</Bouton>
              : <Bouton onClick={() => modifier((q) => reprendreCampagne(q, c.id))}>Reprendre</Bouton>}
          </div>
          <Carte>
            <Ligne icone="parchemin" titre="Notes" sous={c.notes.length ? pluriel(c.notes.length, 'note') : 'Aucune note pour l’instant'} onClick={() => setEcran({ nom: 'notes', id: c.id })} />
            <Ligne icone="personnes" titre="Compagnons" sous={c.compagnons.length ? pluriel(c.compagnons.length, 'compagnon') : 'Aucun compagnon pour l’instant'} onClick={() => setEcran({ nom: 'compagnons', id: c.id })} />
            <Ligne icone="livre" titre="Points clés" sous={nbPoints ? `${pluriel(nbPoints, 'point')} clé${nbPoints > 1 ? 's' : ''}, regroupés par type` : 'Ils viennent de tes notes'} onClick={() => setEcran({ nom: 'points', id: c.id })} />
          </Carte>
        </div>
        {feuilles}
      </SousEcran>
    )
  }

  return (
    <SousEcran perso>
      <div className="pile">
        {miennes.length === 0 && <p className="doux">{p.nom} ne joue encore aucune campagne.</p>}
        {miennes.map((part) => {
          const c = parId.get(part.id)!
          return (
            <Carte key={c.id} titre={c.nom} droite={<Statut part={part} />} className={`carte-campagne${part.niveauFin !== null ? ' terminee' : ''}`}>
              <button className="bloc-touchable" onClick={() => setEcran({ nom: 'detail', id: c.id })}>
                {c.description && <span className="description-campagne">{c.description}</span>}
                <span className="doux">{libelleNiveaux(part)}</span>
              </button>
              <div className="actions-campagne">
                <Bouton onClick={() => setEcran({ nom: 'detail', id: c.id })}>Consulter</Bouton>
                <Bouton variante="danger" onClick={() => setFeuille({ supprimer: c.id })}>Supprimer</Bouton>
              </div>
            </Carte>
          )
        })}
        <Bouton variante="plein" large icone="ajout" onClick={() => setFeuille('nouvelle')}>Nouvelle campagne</Bouton>
        {toutes.some((c) => !participations(p).some((x) => x.id === c.id)) && (
          <button className="lien centre" onClick={() => setFeuille('rejoindre')}>Rejoindre une campagne existante</button>
        )}
      </div>
      {feuilles}
    </SousEcran>
  )
}

function Statut({ part }: { part: Participation }) {
  return part.niveauFin === null ? <span className="statut-campagne en-cours">En cours</span> : <span className="statut-campagne">✓ Terminée</span>
}

// Écran Notes d'une campagne : Nouvelle note, puis les notes de la plus récente à la plus ancienne.
function EcranNotes({ c, retour, changer }: { c: Campagne; retour: () => void; changer: (f: (c: Campagne) => Campagne) => void }) {
  const [vue, setVue] = useState<null | { note: Note; nouvelle?: boolean } | { lire: string }>(null)
  const [supprimer, setSupprimer] = useState(false)
  const fermer = () => { setVue(null); setSupprimer(false) }
  const notes = notesTriees(c)
  const lue = vue && 'lire' in vue ? c.notes.find((n) => n.id === vue.lire) : undefined
  return (
    <SousEcran perso titre="Notes" sousTitre={c.nom} onRetour={retour}>
      <div className="pile">
        <Bouton variante="plein" large icone="ajout" onClick={() => setVue({ note: nouvelleNote(), nouvelle: true })}>Nouvelle note</Bouton>
        {notes.length > 0 && (
          <Carte titre="Notes" droite={`${notes.length}`}>
            {notes.map((n) => (
              <button key={n.id} className="ligne-note" onClick={() => setVue({ lire: n.id })}>
                <b>{n.titre || 'Sans titre'}</b>
                <small>{dateLisible(n.date)}</small>
                {n.recit && <span className="recit-court">{n.recit}</span>}
                <small>{n.points.length ? `${pluriel(n.points.length, 'point')} clé${n.points.length > 1 ? 's' : ''}` : 'Aucun point clé'}</small>
              </button>
            ))}
          </Carte>
        )}
      </div>
      {lue && (
        <Feuille titre={lue.titre || 'Sans titre'} sousTitre={dateLisible(lue.date)} onFermer={fermer}
          pied={supprimer
            ? <div className="grille-2"><Bouton onClick={() => setSupprimer(false)}>Garder</Bouton><Bouton variante="danger" onClick={() => { changer((x) => ({ ...x, notes: x.notes.filter((y) => y.id !== lue.id) })); setSupprimer(false); fermer() }}>Supprimer pour de bon</Bouton></div>
            : <div className="grille-2"><Bouton icone="crayon" onClick={() => setVue({ note: lue })}>Modifier</Bouton><Bouton variante="danger" onClick={() => setSupprimer(true)}>Supprimer</Bouton></div>}>
          {lue.recit && <div className="texte-regle recit">{lue.recit}</div>}
          {lue.points.length > 0 && <PointsDeNote points={lue.points} />}
          {supprimer && <p><b>Supprimer cette note ?</b> Elle sera effacée, sans retour possible.</p>}
        </Feuille>
      )}
      {vue && 'note' in vue && (
        <EditeurNote note={vue.note} campagne={c} nouvelle={!!vue.nouvelle} onFermer={fermer}
          onSauver={(n) => changer((x) => ({ ...x, notes: x.notes.some((y) => y.id === n.id) ? x.notes.map((y) => (y.id === n.id ? n : y)) : [...x.notes, n] }))}
          onEnregistrer={fermer} />
      )}
    </SousEcran>
  )
}

function EcranCompagnons({ c, retour, changer }: { c: Campagne; retour: () => void; changer: (f: (c: Campagne) => Campagne) => void }) {
  const [edite, setEdite] = useState<Compagnon | null>(null)
  const liste = [...c.compagnons].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return (
    <SousEcran perso titre="Compagnons" sousTitre={c.nom} onRetour={retour}>
      <div className="pile">
        {liste.length > 0 && (
          <Carte>
            {liste.map((k) => (
              <button key={k.id} className="ligne ligne-compagnon" onClick={() => setEdite(k)}>
                <Vignette k={k} />
                <span><b>{k.nom}</b><small>{resumeCompagnon(k) || 'Touche pour compléter'}</small></span>
              </button>
            ))}
          </Carte>
        )}
        <Bouton variante="plein" large icone="ajout" onClick={() => setEdite(nouveauCompagnon())}>Ajouter un compagnon</Bouton>
      </div>
      {edite && (
        <EditeurCompagnon k={edite} nouveau={!c.compagnons.some((x) => x.id === edite.id)} onFermer={() => setEdite(null)}
          onEnregistrer={(k) => { changer((x) => ({ ...x, compagnons: x.compagnons.some((y) => y.id === k.id) ? x.compagnons.map((y) => (y.id === k.id ? k : y)) : [...x.compagnons, k] })); setEdite(null) }}
          onSupprimer={() => { changer((x) => ({ ...x, compagnons: x.compagnons.filter((y) => y.id !== edite.id) })); setEdite(null) }} />
      )}
    </SousEcran>
  )
}

// Tous les points clés de la campagne, par type ; lecture seule (on les ajoute depuis une note).
function EcranPoints({ c, retour }: { c: Campagne; retour: () => void }) {
  const [vue, setVue] = useState<null | { point: EntreeResume; type: string; typeId: TypePoint } | { lire: string }>(null)
  const groupes = resume(c)
  const lue = vue && 'lire' in vue ? c.notes.find((n) => n.id === vue.lire) : undefined
  return (
    <SousEcran perso titre="Points clés" sousTitre={c.nom} onRetour={retour}>
      <div className="pile">
        {groupes.length === 0 && <p className="doux">Pas encore de point clé. Ajoute-les dans tes notes (PNJ, lieu, indice, objet, quête).</p>}
        {groupes.map((g) => (
          <Carte key={g.type.id} titre={g.type.pluriel} droite={`${g.entrees.length}`}>
            <div className="puces-resume">
              {g.entrees.map((e) => (
                <button key={e.texte} className="puce-resume" onClick={() => setVue({ point: e, type: g.type.nom, typeId: g.type.id })}>
                  {e.texte}{e.notes.length > 1 && <small>× {e.notes.length}</small>}
                </button>
              ))}
            </div>
          </Carte>
        ))}
      </div>
      {vue && 'point' in vue && (
        <Feuille titre={vue.point.texte} sousTitre={`${vue.type} · cité dans ${pluriel(vue.point.notes.length, 'note')}`} onFermer={() => setVue(null)}>
          {vue.point.notes.map((id) => c.notes.find((n) => n.id === id)).filter((n): n is Note => !!n).map((n) => (
            <Ligne key={n.id} icone="parchemin" titre={n.titre || 'Sans titre'} onClick={() => setVue({ lire: n.id })}
              sous={[dateLisible(n.date), n.points.find((pt) => pt.type === vue.typeId && memeMotCle(pt.texte, vue.point.texte))?.description].filter(Boolean).join(' · ')} />
          ))}
        </Feuille>
      )}
      {lue && (
        <Feuille titre={lue.titre || 'Sans titre'} sousTitre={dateLisible(lue.date)} onFermer={() => setVue(null)}>
          {lue.recit && <div className="texte-regle recit">{lue.recit}</div>}
          {lue.points.length > 0 && <PointsDeNote points={lue.points} />}
        </Feuille>
      )}
    </SousEcran>
  )
}

// Titre, description, En bref et niveaux : création (sans c) ou modification.
function FeuilleInfos({ c, part, niveau, onFermer, onEnregistrer }: { c?: Campagne; part?: Participation; niveau: number; onFermer: () => void; onEnregistrer: (x: Infos) => void }) {
  const [x, setX] = useState<Infos>({ nom: c?.nom ?? '', description: c?.description ?? '', enBref: c?.enBref ?? '', niveauDebut: part?.niveauDebut ?? niveau, niveauFin: part?.niveauFin ?? null })
  const maj = (y: Partial<Infos>) => setX((v) => ({ ...v, ...y }))
  return (
    <Feuille titre={c ? 'Modifier la campagne' : 'Nouvelle campagne'} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!x.nom.trim()} onClick={() => onEnregistrer({ ...x, nom: x.nom.trim(), description: x.description.trim(), enBref: x.enBref.trim() })}>{x.nom.trim() ? (c ? 'Enregistrer' : 'Créer la campagne') : 'Donne-lui un titre'}</Bouton>}>
      <Champ libelle="Titre" valeur={x.nom} onChange={(nom) => maj({ nom })} exemple="La Mine perdue" />
      <Champ libelle="Description" long valeur={x.description} onChange={(description) => maj({ description })} exemple="Le cadre, le MJ, le ton de la campagne…" />
      <Champ libelle="En bref" long valeur={x.enBref} onChange={(enBref) => maj({ enBref })} exemple="Le groupe cherche le grimoire volé à Phandaline…" aide="Où en est la campagne aujourd'hui" />
      <div className="champ-ligne"><span>Niveau de début</span>
        <Compteur libelle="Niveau de début" valeur={x.niveauDebut} min={1} max={x.niveauFin ?? 20} onChange={(niveauDebut) => maj({ niveauDebut })} />
      </div>
      {x.niveauFin !== null && (
        <div className="champ-ligne"><span>Niveau de fin</span>
          <Compteur libelle="Niveau de fin" valeur={x.niveauFin} min={x.niveauDebut} max={20} onChange={(niveauFin) => maj({ niveauFin })} />
        </div>
      )}
    </Feuille>
  )
}

function FeuilleTerminer({ nom, campagne, niveau, debut, onFermer, onTerminer }: { nom: string; campagne: string; niveau: number; debut: number; onFermer: () => void; onTerminer: (n: number) => void }) {
  const [n, setN] = useState(Math.max(niveau, debut))
  return (
    <Feuille titre="Clôturer la campagne" sousTitre={campagne} onFermer={onFermer}
      pied={<Bouton variante="plein" large onClick={() => onTerminer(n)}>Clôturer au niveau {n}</Bouton>}>
      <p>{nom} clôture la campagne au niveau {n}. Tu pourras la reprendre plus tard.</p>
      <div className="champ-ligne"><span>Niveau de fin</span>
        <Compteur libelle="Niveau de fin" valeur={n} min={debut} max={20} onChange={setN} />
      </div>
    </Feuille>
  )
}

function FeuilleSupprimer({ c, perso, onFermer, onSupprimer }: { c: Campagne; perso: string; onFermer: () => void; onSupprimer: () => void }) {
  const [autres, setAutres] = useState<string[]>([])
  useEffect(() => { void depot.joueursCampagne(c.id, perso).then(setAutres) }, [c.id, perso])
  return (
    <Feuille titre={`Supprimer « ${c.nom} » ?`} onFermer={onFermer}
      pied={<div className="grille-2"><Bouton onClick={onFermer}>Garder</Bouton><Bouton variante="danger" onClick={onSupprimer}>Supprimer pour de bon</Bouton></div>}>
      <p>{c.notes.length || c.compagnons.length
        ? `${[c.notes.length ? `Ses ${pluriel(c.notes.length, 'note')}` : '', c.compagnons.length ? `${c.notes.length ? 'ses' : 'Ses'} ${pluriel(c.compagnons.length, 'compagnon')}` : ''].filter(Boolean).join(' et ')} seront effacés, sans retour possible.`
        : 'Elle n’a encore ni note ni compagnon. La suppression est définitive.'}</p>
      {autres.length > 0 && <p><b>Elle disparaîtra aussi pour {autres.join(', ')}.</b></p>}
    </Feuille>
  )
}

function FeuilleRejoindre({ campagnes, onFermer, rejoindre }: { campagnes: Campagne[]; onFermer: () => void; rejoindre: (id: string) => void }) {
  const p = usePerso()
  return (
    <Feuille titre="Rejoindre une campagne" sousTitre={`${p.nom} commence au niveau ${niveauActuel(p)}`} onFermer={onFermer}>
      {[...campagnes].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((x) => (
        <Ligne key={x.id} titre={x.nom} sous={x.description || `${pluriel(x.notes.length, 'note')} · ${pluriel(x.compagnons.length, 'compagnon')}`} onClick={() => rejoindre(x.id)} />
      ))}
    </Feuille>
  )
}

// Points clés d'une note, regroupés par type : le type en titre or, puis « Mot clé : description ».
function PointsDeNote({ points }: { points: PointCle[] }) {
  return (
    <>
      {TYPES_POINT.filter((t) => points.some((pt) => pt.type === t.id)).map((t) => (
        <div key={t.id} className="groupe-points">
          <h4 className="sous-titre">{t.pluriel}</h4>
          <ul className="points-note">
            {points.filter((pt) => pt.type === t.id).map((pt, i) => (
              <li key={i}><b>{pt.texte}</b>{pt.description && <> : {pt.description}</>}</li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

const NOUVEAU = '__nouveau'
// Mot clé d'un point : ceux déjà employés pour ce type dans la campagne, ou un nouveau.
function ChoixMotCle({ valeur, existants, onChange }: { valeur: string; existants: string[]; onChange: (v: string) => void }) {
  const [nouveau, setNouveau] = useState(!existants.length || (!!valeur && !existants.includes(valeur)))
  return (
    <>
      {existants.length > 0 && (
        <ListeDeroulante libelle="Mot clé" valeur={nouveau ? NOUVEAU : valeur}
          options={[{ id: '', libelle: 'Choisis…' }, ...existants.map((m) => ({ id: m, libelle: m })), { id: NOUVEAU, libelle: 'Nouveau mot clé…' }]}
          onChange={(v) => { if (v === NOUVEAU) { setNouveau(true); onChange('') } else { setNouveau(false); onChange(v) } }} />
      )}
      {nouveau && <Champ libelle={existants.length ? 'Nouveau mot clé' : 'Mot clé'} valeur={valeur} onChange={onChange} exemple="Sildar Hallwinter" />}
    </>
  )
}

// Création ou modification d'un point clé, dans sa propre feuille (retour JeanPhi du 2026-12-19).
function FeuillePoint({ pt: pt0, nouveau, existants, onFermer, onEnregistrer, onRetirer }: {
  pt: PointCle; nouveau: boolean; existants: (t: TypePoint) => string[]; onFermer: () => void; onEnregistrer: (pt: PointCle) => void; onRetirer: () => void
}) {
  const [pt, setPt] = useState(pt0)
  const maj = (x: Partial<PointCle>) => setPt((v) => ({ ...v, ...x }))
  const ok = !!pt.texte.trim()
  return (
    <Feuille titre={nouveau ? 'Nouveau point clé' : 'Modifier le point clé'} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!ok} onClick={() => onEnregistrer({ type: pt.type, texte: pt.texte.trim(), ...(pt.description?.trim() ? { description: pt.description.trim() } : {}) })}>{ok ? 'Enregistrer' : 'Choisis un mot clé'}</Bouton>}>
      <ListeDeroulante libelle="Type" valeur={pt.type} onChange={(type) => maj({ type, texte: '' })} options={TYPES_POINT.map((t) => ({ id: t.id, libelle: t.nom }))} />
      <ChoixMotCle key={pt.type} valeur={pt.texte} existants={existants(pt.type)} onChange={(texte) => maj({ texte })} />
      <Champ libelle="Description" long valeur={pt.description ?? ''} onChange={(description) => maj({ description })} exemple="Ce que cette séance t’a appris." />
      {!nouveau && <button className="lien lien-danger" onClick={onRetirer}>Retirer ce point clé de la note</button>}
    </Feuille>
  )
}

// Points clés triés par type (ordre PNJ, Lieu, Indice, Objet, Quête), puis par mot clé.
const rangType = (t: TypePoint) => TYPES_POINT.findIndex((x) => x.id === t)
const trierPoints = (l: PointCle[]) => [...l].sort((a, b) => rangType(a.type) - rangType(b.type) || a.texte.localeCompare(b.texte, 'fr'))

// Retour JeanPhi du 2026-12-19 : chaque point clé ajouté ou modifié est enregistré tout de suite avec la note.
function EditeurNote({ note, campagne, nouvelle, onFermer, onSauver, onEnregistrer }: {
  note: Note; campagne: Campagne; nouvelle: boolean; onFermer: () => void; onSauver: (n: Note) => void; onEnregistrer: () => void
}) {
  const [n, setN] = useState({ ...note, points: trierPoints(note.points) })
  const maj = (x: Partial<Note>) => setN((v) => ({ ...v, ...x }))
  const [point, setPoint] = useState<null | { i: number | null; pt: PointCle }>(null)
  const propre = (x: Note): Note => ({ ...x, titre: x.titre.trim(), recit: x.recit.trim(), points: trierPoints(x.points.filter((pt) => pt.texte.trim()).map((pt) => ({ type: pt.type, texte: pt.texte.trim(), ...(pt.description?.trim() ? { description: pt.description.trim() } : {}) }))) })
  const vide = !n.titre.trim() && !n.recit.trim() && !n.points.some((pt) => pt.texte.trim())
  const changerPoints = (points: PointCle[]) => { const x = propre({ ...n, points }); setN(x); onSauver(x) }
  // Les mots clés des autres notes et ceux déjà saisis dans celle-ci.
  const existants = (type: TypePoint, i: number) => [...new Set([...motsCles({ ...campagne, notes: campagne.notes.filter((x) => x.id !== n.id) }, type),
    ...n.points.filter((pt, k) => k !== i && pt.type === type && pt.texte.trim()).map((pt) => pt.texte.trim())])].sort((a, b) => a.localeCompare(b, 'fr'))
  const ajouter = () => setPoint({ i: null, pt: { type: n.points.at(-1)?.type ?? 'pnj', texte: '' } })
  return (
    <Feuille titre={nouvelle ? 'Nouvelle note' : 'Modifier la note'} onFermer={onFermer}>
      <Champ libelle="Titre" valeur={n.titre} onChange={(titre) => maj({ titre })} exemple="Séance 4 : la crypte" />
      <div className="champ">
        <label htmlFor="date-note">Date</label>
        <div className="champ-boite"><input id="date-note" type="date" value={n.date} onChange={(e) => maj({ date: e.target.value || n.date })} /></div>
      </div>
      <Champ libelle="Récit" long valeur={n.recit} onChange={(recit) => maj({ recit })} exemple="Ce qui s’est passé, en vrac." />
      <Bouton variante="plein" large desactive={vide} onClick={() => { onSauver(propre(n)); onEnregistrer() }}>Enregistrer</Bouton>
      <h4 className="sous-titre">Points clés</h4>
      <Bouton icone="ajout" onClick={ajouter}>Ajouter un point clé</Bouton>
      {n.points.length > 0 && (
        <>
          <div className="liste-points">
            {n.points.map((pt, i) => (
              <Ligne key={`${pt.type}-${pt.texte}-${i}`} titre={pt.texte} sous={[nomType(pt.type), pt.description].filter(Boolean).join(' · ')} onClick={() => setPoint({ i, pt })} />
            ))}
          </div>
          <button className="lien" onClick={ajouter}>+ Ajouter un point clé</button>
        </>
      )}
      {point && (
        <FeuillePoint pt={point.pt} nouveau={point.i === null} existants={(type) => existants(type, point.i ?? -1)} onFermer={() => setPoint(null)}
          onEnregistrer={(pt) => { changerPoints(point.i === null ? [...n.points, pt] : n.points.map((x, k) => (k === point.i ? pt : x))); setPoint(null) }}
          onRetirer={() => { changerPoints(n.points.filter((_, k) => k !== point.i)); setPoint(null) }} />
      )}
    </Feuille>
  )
}

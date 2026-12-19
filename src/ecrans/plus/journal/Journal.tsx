// Lot 6a, RM34 : le journal de campagne. Notes (titre, date, récit, points clés typés) et résumé automatique.
import './journal.css'
import { useEffect, useState } from 'react'
import { Bouton, Carte, Feuille, Ligne } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { SousEcran } from '../../../composants/EnTete'
import { depot, useModifier, usePerso } from '../../../etat/magasin'
import { nouvelleCampagne, nouvelleNote, notesTriees, resume, TYPES_POINT, type Campagne, type EntreeResume, type Note, type TypePoint } from '../../../regles/journal'
import { useCampagne } from './campagne'

const dateLisible = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' })
const nomType = (t: TypePoint) => TYPES_POINT.find((x) => x.id === t)!.nom

type Vue = null | { note: Note; nouvelle?: boolean } | { lire: string } | { point: EntreeResume; type: string } | 'enBref' | 'campagnes'

export default function Journal({ retour }: { retour: () => void }) {
  const p = usePerso()
  const { campagne: c, charge, changer } = useCampagne()
  const [vue, setVue] = useState<Vue>(null)
  const fermer = () => setVue(null)
  if (!charge) return <SousEcran perso titre="Journal" onRetour={retour}><p className="doux">Chargement…</p></SousEcran>

  const notes = c ? notesTriees(c) : []
  const groupes = c ? resume(c) : []
  const lue = vue && typeof vue === 'object' && 'lire' in vue ? c?.notes.find((n) => n.id === vue.lire) : undefined

  return (
    <SousEcran perso titre="Journal" onRetour={retour}>
      <div className="pile">
        <Carte titre={c?.nom ?? 'Pas encore de campagne'} droite={<button className="lien" onClick={() => setVue('campagnes')}>{c ? 'Changer' : 'Choisir'}</button>}>
          {c ? (
            <button className="bloc-touchable" onClick={() => setVue('enBref')}>
              <span className="etiquette">En bref</span>
              <span className={c.enBref ? 'recit' : 'doux'}>{c.enBref || 'Touche pour résumer la campagne en quelques lignes.'}</span>
            </button>
          ) : <p className="doux">Ta première note crée « Ma campagne » pour {p.nom}. Tu pourras la renommer.</p>}
        </Carte>

        {groupes.length > 0 && (
          <Carte titre="Points clés">
            {groupes.map((g) => (
              <div key={g.type.id} className="groupe-resume">
                <h4 className="sous-titre">{g.type.pluriel}</h4>
                <div className="puces-resume">
                  {g.entrees.map((e) => (
                    <button key={e.texte} className="puce-resume" onClick={() => setVue({ point: e, type: g.type.nom })}>
                      {e.texte}{e.notes.length > 1 && <small>× {e.notes.length}</small>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </Carte>
        )}

        <Bouton variante="plein" large icone="ajout" onClick={() => setVue({ note: nouvelleNote(), nouvelle: true })}>Nouvelle note</Bouton>
        {notes.length > 0 && (
          <Carte titre="Notes" droite={`${notes.length}`}>
            {notes.map((n) => (
              <Ligne key={n.id} icone="parchemin" titre={n.titre || 'Sans titre'} onClick={() => setVue({ lire: n.id })}
                sous={[dateLisible(n.date), n.points.length ? `${n.points.length} point${n.points.length > 1 ? 's' : ''} clé${n.points.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')} />
            ))}
          </Carte>
        )}
        <p className="doux centre">Pour dicter, utilise le micro du clavier de ton téléphone.</p>
      </div>

      {vue === 'enBref' && c && <FeuilleEnBref c={c} onFermer={fermer} onEnregistrer={(enBref) => { changer((x) => ({ ...x, enBref })); fermer() }} />}
      {vue === 'campagnes' && <FeuilleCampagnes actuelle={c ?? null} onFermer={fermer} changerNom={(nom) => changer((x) => ({ ...x, nom }))} />}
      {lue && (
        <Feuille titre={lue.titre || 'Sans titre'} sousTitre={dateLisible(lue.date)} onFermer={fermer}
          pied={<Bouton large icone="crayon" onClick={() => setVue({ note: lue })}>Modifier</Bouton>}>
          {lue.recit && <div className="texte-regle recit">{lue.recit}</div>}
          {lue.points.length > 0 && (
            <div className="puces-resume">{lue.points.map((pt, i) => <span key={i} className="puce-resume"><small>{nomType(pt.type)}</small> {pt.texte}</span>)}</div>
          )}
        </Feuille>
      )}
      {vue && typeof vue === 'object' && 'point' in vue && c && (
        <Feuille titre={vue.point.texte} sousTitre={`${vue.type} · cité dans ${vue.point.notes.length} note${vue.point.notes.length > 1 ? 's' : ''}`} onFermer={fermer}>
          {vue.point.notes.map((id) => c.notes.find((n) => n.id === id)).filter((n): n is Note => !!n).map((n) => (
            <Ligne key={n.id} icone="parchemin" titre={n.titre || 'Sans titre'} sous={dateLisible(n.date)} onClick={() => setVue({ lire: n.id })} />
          ))}
        </Feuille>
      )}
      {vue && typeof vue === 'object' && 'note' in vue && (
        <EditeurNote note={vue.note} nouvelle={!!vue.nouvelle} onFermer={fermer}
          onEnregistrer={(n) => { changer((x) => ({ ...x, notes: x.notes.some((y) => y.id === n.id) ? x.notes.map((y) => (y.id === n.id ? n : y)) : [...x.notes, n] })); setVue({ lire: n.id }) }}
          onSupprimer={() => { changer((x) => ({ ...x, notes: x.notes.filter((y) => y.id !== vue.note.id) })); fermer() }} />
      )}
    </SousEcran>
  )
}

function FeuilleEnBref({ c, onFermer, onEnregistrer }: { c: Campagne; onFermer: () => void; onEnregistrer: (t: string) => void }) {
  const [t, setT] = useState(c.enBref)
  return (
    <Feuille titre="En bref" sousTitre={c.nom} onFermer={onFermer} pied={<Bouton variante="plein" large onClick={() => onEnregistrer(t.trim())}>Enregistrer</Bouton>}>
      <Champ libelle="Où en est la campagne ?" long valeur={t} onChange={setT} exemple="Le groupe cherche le grimoire volé à Phandaline…" />
    </Feuille>
  )
}

function EditeurNote({ note, nouvelle, onFermer, onEnregistrer, onSupprimer }: {
  note: Note; nouvelle: boolean; onFermer: () => void; onEnregistrer: (n: Note) => void; onSupprimer: () => void
}) {
  const [n, setN] = useState(note)
  const [confirmer, setConfirmer] = useState(false)
  const maj = (x: Partial<Note>) => setN((v) => ({ ...v, ...x }))
  const majPoint = (i: number, x: Partial<Note['points'][number]>) => maj({ points: n.points.map((pt, k) => (k === i ? { ...pt, ...x } : pt)) })
  const propre = (): Note => ({ ...n, titre: n.titre.trim(), recit: n.recit.trim(), points: n.points.filter((pt) => pt.texte.trim()).map((pt) => ({ ...pt, texte: pt.texte.trim() })) })
  const vide = !n.titre.trim() && !n.recit.trim() && !n.points.some((pt) => pt.texte.trim())
  return (
    <Feuille titre={nouvelle ? 'Nouvelle note' : 'Modifier la note'} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={vide} onClick={() => onEnregistrer(propre())}>Enregistrer</Bouton>}>
      <Champ libelle="Titre" valeur={n.titre} onChange={(titre) => maj({ titre })} exemple="Séance 4 : la crypte" />
      <div className="champ">
        <label htmlFor="date-note">Date</label>
        <div className="champ-boite"><input id="date-note" type="date" value={n.date} onChange={(e) => maj({ date: e.target.value || n.date })} /></div>
      </div>
      <Champ libelle="Récit" long valeur={n.recit} onChange={(recit) => maj({ recit })} exemple="Ce qui s’est passé, en vrac." />
      <h4 className="sous-titre">Points clés</h4>
      {n.points.map((pt, i) => (
        <div key={i} className="point-cle">
          <ListeDeroulante libelle="Type" valeur={pt.type} onChange={(type) => majPoint(i, { type })} options={TYPES_POINT.map((t) => ({ id: t.id, libelle: t.nom }))} />
          <Champ libelle="Quoi" valeur={pt.texte} onChange={(texte) => majPoint(i, { texte })} exemple="Sildar Hallwinter" />
          <button className="rond" aria-label="Retirer ce point clé" onClick={() => maj({ points: n.points.filter((_, k) => k !== i) })}>×</button>
        </div>
      ))}
      <button className="lien" onClick={() => maj({ points: [...n.points, { type: n.points.at(-1)?.type ?? 'pnj', texte: '' }] })}>+ Ajouter un point clé (PNJ, lieu, indice, objet, quête)</button>
      {!nouvelle && (confirmer
        ? <div className="grille-2"><Bouton onClick={() => setConfirmer(false)}>Garder</Bouton><Bouton variante="danger" onClick={onSupprimer}>Supprimer pour de bon</Bouton></div>
        : <button className="lien lien-danger" onClick={() => setConfirmer(true)}>Supprimer cette note</button>)}
    </Feuille>
  )
}

// Choisir la campagne du personnage, en créer une, ou renommer celle en cours.
function FeuilleCampagnes({ actuelle, onFermer, changerNom }: { actuelle: Campagne | null; onFermer: () => void; changerNom: (nom: string) => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [toutes, setToutes] = useState<Campagne[]>([])
  const [nom, setNom] = useState(actuelle?.nom ?? '')
  const [nouvelle, setNouvelle] = useState('')
  useEffect(() => { void depot.campagnes().then(setToutes) }, [])
  const rejoindre = (id: string) => { modifier((q) => ({ ...q, campagne: id })); onFermer() }
  return (
    <Feuille titre="Campagne" sousTitre={`Celle de ${p.nom}`} onFermer={onFermer}>
      {actuelle && (
        <>
          <Champ libelle="Nom de la campagne" valeur={nom} onChange={setNom} />
          <Bouton large desactive={!nom.trim() || nom.trim() === actuelle.nom} onClick={() => { changerNom(nom.trim()); onFermer() }}>Renommer</Bouton>
        </>
      )}
      {toutes.filter((x) => x.id !== actuelle?.id).length > 0 && <h4 className="sous-titre">Rejoindre une autre campagne</h4>}
      {toutes.filter((x) => x.id !== actuelle?.id).map((x) => (
        <Ligne key={x.id} titre={x.nom} sous={`${x.notes.length} note${x.notes.length > 1 ? 's' : ''} · ${x.compagnons.length} compagnon${x.compagnons.length > 1 ? 's' : ''}`} onClick={() => rejoindre(x.id)} />
      ))}
      <h4 className="sous-titre">Nouvelle campagne</h4>
      <Champ libelle="Nom" valeur={nouvelle} onChange={setNouvelle} exemple="La Mine perdue" />
      <Bouton large icone="ajout" desactive={!nouvelle.trim()} onClick={async () => { const c = nouvelleCampagne(nouvelle.trim()); await depot.enregistrerCampagne(c); rejoindre(c.id) }}>Créer et y ranger {p.nom}</Bouton>
      {actuelle && <button className="lien" onClick={() => { modifier((q) => ({ ...q, campagne: null })); onFermer() }}>Retirer {p.nom} de cette campagne</button>}
    </Feuille>
  )
}

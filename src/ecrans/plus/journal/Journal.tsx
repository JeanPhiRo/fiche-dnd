// Lot 6a, RM34 : le journal de campagne. Notes (titre, date, récit, points clés typés) et résumé automatique.
// Retour JeanPhi du 2026-12-19 : une campagne a un titre, une description et un « En bref », modifiables ensemble ;
// on la crée ou on en choisit une autre ici, et ses compagnons se gèrent dans le Journal (plus d'écran à part).
import './journal.css'
import { useEffect, useState } from 'react'
import { Bouton, Carte, Feuille, Ligne } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { SousEcran } from '../../../composants/EnTete'
import { depot, useModifier, usePerso } from '../../../etat/magasin'
import { nouveauCompagnon, nouvelleCampagne, nouvelleNote, notesTriees, resume, TYPES_POINT, type Campagne, type Compagnon, type EntreeResume, type Note, type TypePoint } from '../../../regles/journal'
import { useCampagne } from './campagne'
import { EditeurCompagnon, resumeCompagnon, Vignette } from './Compagnons'

const dateLisible = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' })
const nomType = (t: TypePoint) => TYPES_POINT.find((x) => x.id === t)!.nom

type Vue = null | { note: Note; nouvelle?: boolean } | { lire: string } | { point: EntreeResume; type: string } | { compagnon: Compagnon } | 'infos' | 'nouvelle' | 'campagnes'

export default function Journal({ retour }: { retour: () => void }) {
  const p = usePerso()
  const { campagne: c, charge, changer } = useCampagne()
  const modifier = useModifier()
  const rejoindre = (id: string | null) => modifier((q) => ({ ...q, campagne: id }))
  const [vue, setVue] = useState<Vue>(null)
  const fermer = () => setVue(null)
  if (!charge) return <SousEcran perso titre="Journal" onRetour={retour}><p className="doux">Chargement…</p></SousEcran>

  const notes = c ? notesTriees(c) : []
  const groupes = c ? resume(c) : []
  const compagnons = [...(c?.compagnons ?? [])].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  const lue = vue && typeof vue === 'object' && 'lire' in vue ? c?.notes.find((n) => n.id === vue.lire) : undefined

  return (
    <SousEcran perso titre="Journal" onRetour={retour}>
      <div className="pile">
        {c ? (
          <Carte titre={c.nom} droite={<button className="lien" onClick={() => setVue('campagnes')}>Changer</button>}>
            {c.description && <p className="recit">{c.description}</p>}
            <div className="bloc-touchable">
              <span className="etiquette">En bref</span>
              <span className={c.enBref ? 'recit' : 'doux'}>{c.enBref || 'Pas encore de résumé.'}</span>
            </div>
            <Bouton large icone="crayon" onClick={() => setVue('infos')}>Modifier la campagne</Bouton>
          </Carte>
        ) : (
          <Carte titre="Pas encore de campagne">
            <p className="doux">Crée la campagne de {p.nom} ou rejoins-en une qui existe déjà.</p>
            <Bouton variante="plein" large icone="ajout" onClick={() => setVue('nouvelle')}>Nouvelle campagne</Bouton>
            <button className="lien" onClick={() => setVue('campagnes')}>Choisir une campagne existante</button>
          </Carte>
        )}

        {c && (
          <Carte titre="Compagnons" droite={compagnons.length ? `${compagnons.length}` : undefined}>
            {compagnons.map((k) => (
              <button key={k.id} className="ligne ligne-compagnon" onClick={() => setVue({ compagnon: k })}>
                <Vignette k={k} />
                <span><b>{k.nom}</b><small>{resumeCompagnon(k) || 'Touche pour compléter'}</small></span>
              </button>
            ))}
            <button className="lien" onClick={() => setVue({ compagnon: nouveauCompagnon() })}>+ Ajouter un compagnon</button>
          </Carte>
        )}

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

      {vue === 'infos' && c && <FeuilleInfos c={c} onFermer={fermer} onEnregistrer={(infos) => { changer((x) => ({ ...x, ...infos })); fermer() }} />}
      {vue === 'nouvelle' && <FeuilleInfos onFermer={fermer} onEnregistrer={async (infos) => { const n = nouvelleCampagne(infos.nom, infos.description, infos.enBref); await depot.enregistrerCampagne(n); rejoindre(n.id); fermer() }} />}
      {vue === 'campagnes' && <FeuilleCampagnes actuelle={c ?? null} onFermer={fermer} rejoindre={(id) => { rejoindre(id); fermer() }} creer={() => setVue('nouvelle')} />}
      {vue && typeof vue === 'object' && 'compagnon' in vue && (
        <EditeurCompagnon k={vue.compagnon} nouveau={!c?.compagnons.some((x) => x.id === vue.compagnon.id)} onFermer={fermer}
          onEnregistrer={(k) => { changer((x) => ({ ...x, compagnons: x.compagnons.some((y) => y.id === k.id) ? x.compagnons.map((y) => (y.id === k.id ? k : y)) : [...x.compagnons, k] })); fermer() }}
          onSupprimer={() => { changer((x) => ({ ...x, compagnons: x.compagnons.filter((y) => y.id !== vue.compagnon.id) })); fermer() }} />
      )}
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

// Titre, description et « En bref » d'une campagne : création (sans c) ou modification.
function FeuilleInfos({ c, onFermer, onEnregistrer }: { c?: Campagne; onFermer: () => void; onEnregistrer: (x: { nom: string; description: string; enBref: string }) => void }) {
  const [nom, setNom] = useState(c?.nom ?? '')
  const [description, setDescription] = useState(c?.description ?? '')
  const [enBref, setEnBref] = useState(c?.enBref ?? '')
  return (
    <Feuille titre={c ? 'Modifier la campagne' : 'Nouvelle campagne'} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!nom.trim()} onClick={() => onEnregistrer({ nom: nom.trim(), description: description.trim(), enBref: enBref.trim() })}>{nom.trim() ? (c ? 'Enregistrer' : 'Créer la campagne') : 'Donne-lui un titre'}</Bouton>}>
      <Champ libelle="Titre" valeur={nom} onChange={setNom} exemple="La Mine perdue" />
      <Champ libelle="Description" long valeur={description} onChange={setDescription} exemple="Le cadre, le MJ, le ton de la campagne…" />
      <Champ libelle="En bref" long valeur={enBref} onChange={setEnBref} exemple="Le groupe cherche le grimoire volé à Phandaline…" aide="Où en est la campagne aujourd'hui" />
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

// Choisir la campagne du personnage ou en créer une.
function FeuilleCampagnes({ actuelle, onFermer, rejoindre, creer }: { actuelle: Campagne | null; onFermer: () => void; rejoindre: (id: string | null) => void; creer: () => void }) {
  const p = usePerso()
  const [toutes, setToutes] = useState<Campagne[]>([])
  useEffect(() => { void depot.campagnes().then(setToutes) }, [])
  const autres = toutes.filter((x) => x.id !== actuelle?.id).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return (
    <Feuille titre="Campagnes" sousTitre={`Celle de ${p.nom}`} onFermer={onFermer}>
      {autres.length > 0 ? <h4 className="sous-titre">Choisir une autre campagne</h4> : <p className="doux">Aucune autre campagne pour l'instant.</p>}
      {autres.map((x) => (
        <Ligne key={x.id} titre={x.nom} sous={x.description || `${x.notes.length} note${x.notes.length > 1 ? 's' : ''} · ${x.compagnons.length} compagnon${x.compagnons.length > 1 ? 's' : ''}`} onClick={() => rejoindre(x.id)} />
      ))}
      <Bouton variante="plein" large icone="ajout" onClick={creer}>Nouvelle campagne</Bouton>
      {actuelle && <button className="lien" onClick={() => rejoindre(null)}>Retirer {p.nom} de cette campagne</button>}
    </Feuille>
  )
}

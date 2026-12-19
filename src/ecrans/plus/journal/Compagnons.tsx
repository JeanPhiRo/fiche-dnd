// Lot 6a, RM35 : les compagnons d'aventure, fiche légère rangée dans la campagne (pas de CA ni de PV).
import './journal.css'
import { useState } from 'react'
import { Bouton, Carte, Compteur, Feuille } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { SousEcran } from '../../../composants/EnTete'
import { ChoixPortrait, usePortrait } from '../../../composants/Portrait'
import { usePerso } from '../../../etat/magasin'
import { ALIGNEMENTS, CLASSES_SRD, ESPECES_SRD, nouveauCompagnon, type Compagnon } from '../../../regles/journal'
import { useCampagne } from './campagne'

const AUTRE = '__autre'
const resumeCompagnon = (k: Compagnon) =>
  [[k.classe, k.niveau ? `niv. ${k.niveau}` : ''].filter(Boolean).join(' '), k.espece, k.joueur ? `joué par ${k.joueur}` : ''].filter(Boolean).join(' · ')

function Vignette({ k }: { k: Compagnon }) {
  const image = usePortrait(k.portrait)
  return image ? <img className="vignette" src={image} alt="" /> : <span className="vignette vignette-vide" aria-hidden="true">{(k.nom || '?')[0]}</span>
}

export default function Compagnons({ retour }: { retour: () => void }) {
  const p = usePerso()
  const { campagne: c, charge, changer } = useCampagne()
  const [edite, setEdite] = useState<Compagnon | null>(null)
  if (!charge) return <SousEcran perso titre="Compagnons" onRetour={retour}><p className="doux">Chargement…</p></SousEcran>
  const liste = [...(c?.compagnons ?? [])].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return (
    <SousEcran perso titre="Compagnons" onRetour={retour}>
      <div className="pile">
        <p className="doux">{c ? `Les compagnons de ${p.nom} dans « ${c.nom} ».` : `Ton premier compagnon crée « Ma campagne » pour ${p.nom}.`}</p>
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
        <EditeurCompagnon k={edite} nouveau={!c?.compagnons.some((x) => x.id === edite.id)} onFermer={() => setEdite(null)}
          onEnregistrer={(k) => { changer((x) => ({ ...x, compagnons: x.compagnons.some((y) => y.id === k.id) ? x.compagnons.map((y) => (y.id === k.id ? k : y)) : [...x.compagnons, k] })); setEdite(null) }}
          onSupprimer={() => { changer((x) => ({ ...x, compagnons: x.compagnons.filter((y) => y.id !== edite.id) })); setEdite(null) }} />
      )}
    </SousEcran>
  )
}

// Liste SRD + « Autre » qui ouvre un champ libre.
function ListeOuAutre({ libelle, valeur, options, onChange }: { libelle: string; valeur: string; options: string[]; onChange: (v: string) => void }) {
  const [autre, setAutre] = useState(!!valeur && !options.includes(valeur))
  return (
    <>
      <ListeDeroulante libelle={libelle} valeur={autre ? AUTRE : valeur}
        options={[...options.map((o) => ({ id: o, libelle: o })), { id: AUTRE, libelle: 'Autre…' }]}
        onChange={(v) => { if (v === AUTRE) { setAutre(true); onChange('') } else { setAutre(false); onChange(v) } }} />
      {autre && <Champ libelle={`${libelle} (autre)`} valeur={valeur} onChange={onChange} />}
    </>
  )
}

function EditeurCompagnon({ k: k0, nouveau, onFermer, onEnregistrer, onSupprimer }: {
  k: Compagnon; nouveau: boolean; onFermer: () => void; onEnregistrer: (k: Compagnon) => void; onSupprimer: () => void
}) {
  const [k, setK] = useState(k0)
  const [confirmer, setConfirmer] = useState(false)
  const maj = (x: Partial<Compagnon>) => setK((v) => ({ ...v, ...x }))
  return (
    <Feuille titre={nouveau ? 'Nouveau compagnon' : k0.nom} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!k.nom.trim()} onClick={() => onEnregistrer({ ...k, nom: k.nom.trim(), joueur: k.joueur.trim() })}>{k.nom.trim() ? 'Enregistrer' : 'Donne-lui un nom'}</Bouton>}>
      <ChoixPortrait id={k.portrait} nom={k.nom} onChange={(portrait) => maj({ portrait })} />
      <Champ libelle="Nom du personnage" valeur={k.nom} onChange={(nom) => maj({ nom })} exemple="Lyra" />
      <Champ libelle="Joueur ou joueuse" valeur={k.joueur} onChange={(joueur) => maj({ joueur })} aide="Facultatif" />
      <ListeOuAutre libelle="Classe" valeur={k.classe} options={CLASSES_SRD} onChange={(classe) => maj({ classe })} />
      <div className="champ-ligne"><span>Niveau</span>
        <Compteur libelle="Niveau" valeur={k.niveau ?? 0} min={0} max={20} format={(n) => (n ? String(n) : '—')} onChange={(n) => maj({ niveau: n || null })} />
      </div>
      <ListeOuAutre libelle="Espèce" valeur={k.espece} options={ESPECES_SRD} onChange={(espece) => maj({ espece })} />
      <ListeDeroulante libelle="Alignement pressenti" valeur={k.alignement}
        options={[{ id: '', libelle: 'Je ne sais pas encore' }, ...ALIGNEMENTS.map((a) => ({ id: a, libelle: a }))]} onChange={(alignement) => maj({ alignement })} />
      <Champ libelle="Notes" long valeur={k.notes} onChange={(notes) => maj({ notes })} exemple="Ce que tu sais de lui, ce qu’il cache…" />
      {!nouveau && (confirmer
        ? <div className="grille-2"><Bouton onClick={() => setConfirmer(false)}>Garder</Bouton><Bouton variante="danger" onClick={onSupprimer}>Supprimer pour de bon</Bouton></div>
        : <button className="lien lien-danger" onClick={() => setConfirmer(true)}>Retirer ce compagnon</button>)}
    </Feuille>
  )
}

// Étape Choix : aperçu de l'élément touché (compétence, sort, don, option), sous le bloc.
// Un seul aperçu par bloc, texte court d'abord, « Lire la suite » pour le texte complet.
import { useEffect, useRef, useState } from 'react'
import { useTexte } from '../../composants/TexteRegle'
import { garderEnPlace } from '../../composants/defilement'
import { misEnForme } from '../../composants/TexteMisEnForme'
import { competences, sort as sortRef, texteSort } from '../../referentiel'
import { NOM_CARAC } from '../../regles/caracteristiques'

export type Vu =
  | { type: 'competence'; id: string; nom: string }
  | { type: 'outil'; id: string; nom: string }
  | { type: 'sort'; id: string; nom: string }
  | { type: 'don'; id: string; nom: string }
  // option d'aptitude de classe (Ordre divin…) : extrait du texte de l'aptitude ; entier : l'option a son propre texte (manifestation, métamagie)
  | { type: 'option'; cle: string; nom: string; entier?: boolean }

const COURT = 220

function Texte({ texte }: { texte: string | undefined }) {
  const [tout, setTout] = useState(false)
  const zone = useRef<HTMLDivElement>(null)
  if (texte === undefined) return <p className="doux">Chargement…</p>
  if (!texte) return null
  const long = texte.length > COURT + 40
  const court = long && !tout ? `${texte.slice(0, COURT).replace(/\s+\S*$/, '')}…` : texte
  return (
    <>
      <div className="texte-regle" ref={zone}>{misEnForme(court)}</div>
      {long && <button className="lien" onClick={(e) => { const b = e.currentTarget; if (zone.current) garderEnPlace(zone.current, tout && 'visible', () => setTout(!tout), b) }}>{tout ? 'Réduire' : 'Lire la suite'}</button>}
    </>
  )
}

// Le passage « **Nom.** … » d'un texte d'aptitude (jusqu'au prochain intertitre).
export function extraitOption(texte: string, nom: string): string {
  const m = new RegExp(`\\*\\*${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[.:]\\*\\*`).exec(texte) // « **Nom.** » ou « **Nom :** »
  if (!m) return texte
  const debut = m.index + m[0].length
  const j = texte.indexOf('**', debut)
  return texte.slice(debut, j > 0 ? j : undefined).trim() // sans l'intertitre, déjà en tête de l'aperçu
}

function TexteSort({ id }: { id: string }) {
  const [t, setT] = useState<string | undefined>(undefined)
  useEffect(() => { let actif = true; void texteSort(id).then((x) => { if (actif) setT(x?.texte ?? '') }); return () => { actif = false } }, [id])
  return <Texte texte={t} />
}

function TexteFamille({ famille, cle, option }: { famille: 'classes' | 'origines' | 'equipement' | 'competences'; cle: string; option?: string }) {
  const t = useTexte(famille, cle)
  return <Texte texte={t === undefined ? undefined : option ? extraitOption(t, option) : t} />
}

export function Apercu({ vu, onFermer }: { vu: Vu; onFermer: () => void }) {
  // L'aperçu est sous la liste : on le ramène doucement à l'écran s'il est caché.
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }) }, [vu.nom])
  let sous = ''
  if (vu.type === 'competence') { const c = competences.find((x) => x.id === vu.id); if (c) sous = NOM_CARAC[c.carac] }
  if (vu.type === 'sort') {
    const s = sortRef(vu.id)
    if (s) sous = [s.niveau === 0 ? 'Sort mineur' : `Niveau ${s.niveau}`, s.ecole, s.incantation, s.portee, s.concentration ? 'concentration' : ''].filter(Boolean).join(' · ')
  }
  return (
    <div ref={ref} className="apercu-choix" role="region" aria-label={`À propos de ${vu.nom}`}>
      <div className="apercu-choix-tete">
        <b>{vu.nom}</b>
        <button className="lien" onClick={onFermer} aria-label="Fermer l’aperçu">Fermer</button>
      </div>
      {sous && <small>{sous}</small>}
      {vu.type === 'competence' && <TexteFamille famille="competences" cle={vu.id} />}
      {vu.type === 'outil' && <TexteFamille famille="equipement" cle={`objet:${vu.id}`} />}
      {vu.type === 'don' && <TexteFamille famille="origines" cle={`don:${vu.id}`} />}
      {vu.type === 'option' && <TexteFamille famille="classes" cle={vu.cle} option={vu.entier ? undefined : vu.nom} />}
      {vu.type === 'sort' && <TexteSort id={vu.id} />}
    </div>
  )
}

// Lancer depuis une feuille d'info : d20 (normal, avantage, désavantage) et dés de dégâts ou de soins.
import { useEffect, useRef, useState } from 'react'
import { lancer, noterLancer, usePerso } from '../etat/magasin'
import { signe } from '../regles/caracteristiques'
import { formuleCritique, lancerD20, lancerFormule, relancerLesUns, type Mode } from '../regles/des'
import { contrainteJet, modeImpose, type TypeJet } from '../regles/etats'
import { Bouton, Segmente } from './ui'
import { sonAttaque } from './son'

const DUREE = 1200 // durée du roulement, en ms (charte : animations marquées mais bridées)
const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Roulement : pendant DUREE, les dés affichent des faces au hasard en tournant, puis se posent sur le vrai résultat.
// Avec « réduire les animations », le résultat s'affiche directement, en fondu.
export function useRoulement() {
  const [roule, setRoule] = useState(false)
  const [tour, setTour] = useState(0)
  const [, setTic] = useState(0)
  const minuteur = useRef<number[]>([])
  useEffect(() => () => minuteur.current.forEach(clearTimeout), [])
  // `apres` renvoie la valeur du d20 gardé d'une attaque (rien pour les autres jets) : le son du 20 ou du 1 joue quand le dé se pose.
  const demarrer = (apres: () => void | number) => {
    minuteur.current.forEach(clearTimeout)
    const naturel = apres() ?? 0
    setTour((t) => t + 1)
    if (mouvementReduit()) { sonAttaque(naturel); return }
    setRoule(true)
    minuteur.current.push(window.setTimeout(() => sonAttaque(naturel), DUREE))
    // Les faces changent de moins en moins vite, comme un dé qui ralentit avant de s'arrêter.
    for (let t = 140, pas = 140; t < DUREE - 100; pas *= 1.18, t += pas) minuteur.current.push(window.setTimeout(() => setTic((x) => x + 1), t))
    minuteur.current.push(window.setTimeout(() => { setRoule(false); navigator.vibrate?.(25) }, DUREE))
  }
  return { roule, tour, demarrer }
}

export function De({ valeur, faces, roule, className = '' }: { valeur: number; faces: number; roule: boolean; className?: string }) {
  return (
    <span className={`de-jete ${roule ? 'roule' : 'pose'} ${className}`} aria-hidden={roule}>
      {roule ? lancer(faces) : valeur}
    </span>
  )
}

// RM28 : un état qui donne l'avantage ou le désavantage règle le lanceur tout seul ; le mode reste modifiable à la main.
export function JetD20({ libelle, bonus, jet = 'libre', carac, nom }: { libelle: string; bonus: number; jet?: TypeJet; carac?: string; nom?: string }) {
  const p = usePerso()
  const contrainte = contrainteJet(p, jet, carac)
  const [mode, setMode] = useState<Mode>(modeImpose(contrainte))
  const [res, setRes] = useState<{ des: number[]; garde: number } | null>(null)
  const { roule, tour, demarrer } = useRoulement()
  const garde = res ? res.des[res.garde] : 0
  return (
    <div className="lanceur">
      <Segmente libelle="Mode du jet" valeur={mode} onChange={(m) => { setMode(m); setRes(null) }}
        options={[{ id: 'normal', libelle: 'Normal' }, { id: 'avantage', libelle: 'Avantage' }, { id: 'desavantage', libelle: 'Désavantage' }]} />
      {contrainte.avantage.length > 0 && <p className="note-etat favorable">Avantage : {contrainte.avantage.join(', ')}.</p>}
      {contrainte.desavantage.length > 0 && <p className="note-etat">Désavantage : {contrainte.desavantage.join(', ')}.</p>}
      {contrainte.avantage.length > 0 && contrainte.desavantage.length > 0 && <p className="doux">Les deux s’annulent : jet normal.</p>}
      {contrainte.echec.length > 0 && <p className="note-etat">Échec d’office : {contrainte.echec.join(', ')}. Pas besoin de lancer.</p>}
      {res && (
        <div className="resultat" aria-live="polite" key={tour}>
          <div className="des">
            {res.des.map((d, i) => (
              <De key={i} valeur={d} faces={20} roule={roule}
                className={`grand${!roule && res.des.length > 1 ? (i === res.garde ? ' garde' : ' ecarte') : ''}${!roule && d === 20 ? ' vingt' : ''}${!roule && d === 1 ? ' un' : ''}`} />
            ))}
            <span className="chiffre-m doux">{signe(bonus)}</span>
          </div>
          <div className={`total${roule ? ' attente' : ' apparait'}`}><span className="chiffre-xl">{roule ? '…' : garde + bonus}</span>
            <span className="doux">{roule ? 'Le dé roule' : garde === 20 ? '20 naturel !' : garde === 1 ? '1 naturel…' : libelle}</span></div>
        </div>
      )}
      <Bouton variante="plein" large icone="d20" desactive={roule} onClick={() => demarrer(() => {
        const r = lancerD20(mode, lancer)
        setRes(r)
        noterLancer(`${nom ? `${nom} · ` : ''}${libelle} : d20 ${signe(bonus)}${mode === 'normal' ? '' : mode === 'avantage' ? ' (avantage)' : ' (désavantage)'}`, r.des, r.des[r.garde] + bonus, r.garde)
        return jet === 'attaque' ? r.des[r.garde] : undefined
      })}>
        {res ? 'Relancer' : `Lancer le d20 ${signe(bonus)}`}
      </Bouton>
    </div>
  )
}

// Retour JeanPhi du 2026-12-18 : avec plusieurs types de dégâts (« parties »), chaque type est lancé à part et son total
// est affiché, pour appliquer une résistance ou une immunité du monstre à un seul type.
type Partie = { formule: string; type: string }
export function JetDes({ formule, libelle, critique = false, nom, bouton, parties, relance1 }: { formule: string; libelle: string; critique?: boolean; nom?: string; bouton?: string; parties?: Partie[]; relance1?: string }) {
  const [res, setRes] = useState<(ReturnType<typeof lancerFormule> & { types?: { type: string; total: number }[]; relances?: { avant: number; apres: number }[] }) | null>(null)
  const [crit, setCrit] = useState(false)
  const { roule, tour, demarrer } = useRoulement()
  const f = crit ? formuleCritique(formule) : formule
  const jeter = (c: boolean) => demarrer(() => {
    const fo = c ? formuleCritique(formule) : formule
    let r: NonNullable<typeof res>
    if (parties && parties.length > 1) {
      const morceaux = parties.map((x) => ({ type: x.type, ...lancerFormule(c ? formuleCritique(x.formule) : x.formule, lancer) }))
      r = { des: morceaux.flatMap((m) => m.des), fixe: morceaux.reduce((t, m) => t + m.fixe, 0), total: morceaux.reduce((t, m) => t + Math.max(0, m.total), 0),
        types: morceaux.map((m) => ({ type: m.type, total: Math.max(0, m.total) })) }
    } else r = lancerFormule(fo, lancer)
    // relance1 = nom de ce qui relance les 1 (ex. « Guérisseur ») ; la relance ne peut pas faire pire, elle est donc automatique.
    if (relance1) r = relancerLesUns(r, lancer)
    setCrit(c); setRes(r)
    noterLancer(`${nom ? `${nom} · ` : ''}${libelle.trim()} : ${fo}${c ? ' (critique)' : ''}${r.types ? ` (${r.types.map((t) => `${t.total} ${t.type}`).join(', ')})` : ''}`, r.des.map((d) => d.valeur), Math.max(0, r.total))
  })
  return (
    <div className="lanceur">
      {res && (
        <div className="resultat" aria-live="polite" key={tour}>
          <div className="des">
            {res.des.map((d, i) => <De key={i} valeur={d.valeur} faces={d.faces} roule={roule} className="petit" />)}
            {res.fixe !== 0 && <span className="chiffre-m doux">{signe(res.fixe)}</span>}
          </div>
          <div className={`total${roule ? ' attente' : ' apparait'}`}><span className="chiffre-xl">{roule ? '…' : Math.max(0, res.total)}</span><span className="doux">{libelle}</span></div>
          {res.types && !roule && (
            <ul className="degats-types">{res.types.map((t, i) => <li key={i}><span className="chiffre-m">{t.total}</span> {t.type}</li>)}</ul>
          )}
        </div>
      )}
      <div className="grille-2">
        <Bouton variante="contour" icone="d20" desactive={roule} onClick={() => jeter(false)}>{bouton ?? formule}</Bouton>
        {critique && <Bouton variante="contour" classe="bouton-critique" desactive={roule} onClick={() => jeter(true)}>Critique</Bouton>}
      </div>
      {crit && res && !roule && <p className="doux">Coup critique : dés doublés ({f}).</p>}
      {relance1 && res?.relances?.length && !roule ? <p className="doux">{relance1} : {res.relances.length > 1 ? `${res.relances.length} dés tombés sur 1 relancés` : '1 relancé'} ({res.relances.map((x) => x.apres).join(', ')}).</p> : null}
    </div>
  )
}

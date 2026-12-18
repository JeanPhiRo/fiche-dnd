// Lot 6a (maquettes 15a/15b, RM36) : le lanceur libre, ouvert par le bouton dé de l'en-tête.
// Tuiles d4 à d100 avec compteur, bonus fixe, avantage/désavantage pour un seul d20.
// Historique : 20 derniers lancers par personnage, vidé au repos long. Pas de raccourcis (reco validée au lot 6).
import '../ecrans/plus/journal/journal.css'
import { useEffect, useState } from 'react'
import { Bouton, Compteur, Feuille, Segmente } from './ui'
import { depot, lancer, usePerso } from '../etat/magasin'
import type { Lancer } from '../donnees/base'
import { lancerD20, type Mode } from '../regles/des'
import { Icone } from './Icone'
import { De, useRoulement } from './Lanceur'

export const FACES = [4, 6, 8, 10, 12, 20, 100] as const
type Compte = Partial<Record<(typeof FACES)[number], number>>

// « 2d6 + 1d8 + 3 » : la formule lisible d'un lancer.
export function formuleLibre(c: Compte, bonus: number): string {
  const des = FACES.filter((f) => c[f]).map((f) => `${c[f]}d${f}`)
  return [des.join(' + '), bonus ? `${bonus > 0 ? '+' : '−'} ${Math.abs(bonus)}` : ''].filter(Boolean).join(' ')
}

// Lance tous les dés demandés. Un seul d20 : avantage ou désavantage possibles (deux d20, on en garde un).
export function lancerLibre(c: Compte, bonus: number, mode: Mode, tirer: (f: number) => number): { des: number[]; ecarte: number | null; total: number } {
  const seulD20 = c[20] === 1 && FACES.every((f) => f === 20 || !c[f])
  if (seulD20 && mode !== 'normal') {
    const r = lancerD20(mode, tirer)
    return { des: r.des, ecarte: 1 - r.garde, total: r.des[r.garde] + bonus }
  }
  const des = FACES.flatMap((f) => Array.from({ length: c[f] ?? 0 }, () => tirer(f)))
  return { des, ecarte: null, total: des.reduce((a, b) => a + b, 0) + bonus }
}

// Faces du i-ème dé d'un résultat (même ordre que lancerLibre : par faces croissantes ; deux d20 en avantage).
function facesDe(c: Compte, r: { des: number[]; ecarte: number | null }, i: number): number {
  if (r.ecarte !== null) return 20
  let n = 0
  for (const f of FACES) { n += c[f] ?? 0; if (i < n) return f }
  return 20
}

const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' })

export default function LanceurLibre({ onFermer }: { onFermer: () => void }) {
  const p = usePerso()
  const [c, setC] = useState<Compte>({ 20: 1 })
  const [bonus, setBonus] = useState(0)
  const [mode, setMode] = useState<Mode>('normal')
  const [resultat, setResultat] = useState<ReturnType<typeof lancerLibre> | null>(null)
  const [historique, setHistorique] = useState<Lancer[]>([])
  useEffect(() => { void depot.lancers(p.id).then(setHistorique) }, [p.id])
  const nb = FACES.reduce((s, f) => s + (c[f] ?? 0), 0)
  const seulD20 = c[20] === 1 && nb === 1
  const formule = formuleLibre(c, bonus)
  const ajouter = (f: (typeof FACES)[number], n: number) => { setResultat(null); setC((x) => ({ ...x, [f]: Math.max(0, Math.min(20, (x[f] ?? 0) + n)) })) }

  const { roule, tour, demarrer } = useRoulement()
  const lancerTout = async () => {
    const r = lancerLibre(c, bonus, seulD20 ? mode : 'normal', lancer)
    demarrer(() => { setResultat(r); return seulD20 && r.des[r.ecarte === null ? 0 : 1 - r.ecarte] === 20 })
    const libelle = `${formule}${seulD20 && mode !== 'normal' ? ` (${mode === 'avantage' ? 'avantage' : 'désavantage'})` : ''}`
    const l: Lancer = { personnage: p.id, quand: new Date().toISOString(), libelle, des: r.des, garde: r.ecarte === null ? -1 : 1 - r.ecarte, total: r.total }
    await depot.ajouterLancer(l)
    const h = await depot.lancers(p.id)
    // L'historique se met à jour quand les dés sont posés, pour ne pas dévoiler le total pendant le roulement.
    window.setTimeout(() => setHistorique(h), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200)
  }

  return (
    <Feuille titre="Lanceur de dés" sousTitre="Touche un dé pour l’ajouter, appui sur − pour l’enlever" onFermer={onFermer}
      pied={<Bouton variante="plein" large icone="d20" desactive={!nb || roule} onClick={lancerTout}>{nb ? `Lancer ${formule}` : 'Choisis au moins un dé'}</Bouton>}>
      <div className="tuiles-des">
        {FACES.map((f) => (
          <button key={f} className={`tuile-de${c[f] ? ' choisie' : ''}`} onClick={() => ajouter(f, 1)} aria-label={`Ajouter un d${f}${c[f] ? `, ${c[f]} choisi${c[f]! > 1 ? 's' : ''}` : ''}`}>
            <b>d{f}</b>
            {!!c[f] && <span className="compte">{c[f]}</span>}
          </button>
        ))}
        <button className="tuile-de tuile-vider" onClick={() => { setC({}); setBonus(0); setResultat(null) }} aria-label="Tout enlever"><Icone nom="fermer" /><small>Vider</small></button>
      </div>
      {nb > 0 && (
        <div className="puces">
          {FACES.filter((f) => c[f]).map((f) => (
            <button key={f} className="puce-resume puce-enlever" onClick={() => ajouter(f, -1)} aria-label={`Enlever un d${f}`}>− d{f}</button>
          ))}
        </div>
      )}
      <div className="champ-ligne"><span>Bonus fixe</span><Compteur libelle="Bonus fixe" valeur={bonus} min={-20} max={30} format={(n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')} onChange={(n) => { setBonus(n); setResultat(null) }} /></div>
      {seulD20 && <Segmente libelle="Mode du d20" valeur={mode} onChange={(m) => { setMode(m); setResultat(null) }}
        options={[{ id: 'normal', libelle: 'Normal' }, { id: 'avantage', libelle: 'Avantage' }, { id: 'desavantage', libelle: 'Désavantage' }]} />}
      {resultat && (
        <div className="resultat-libre" role="status" key={tour}>
          <div className="des des-libres">
            {resultat.des.map((d, i) => (
              <De key={i} valeur={d} faces={facesDe(c, resultat, i)} roule={roule}
                className={`${resultat.des.length > 4 ? 'petit' : 'grand'}${!roule && resultat.ecarte !== null ? (resultat.ecarte === i ? ' ecarte' : ' garde') : ''}`} />
            ))}
            {bonus ? <span className="chiffre-m doux">{bonus > 0 ? '+' : '−'}{Math.abs(bonus)}</span> : null}
          </div>
          <span className={`chiffre-l${roule ? '' : ' apparait'}`}>{roule ? '…' : resultat.total}</span>
          <span className="doux">{roule ? 'Les dés roulent' : formule}</span>
        </div>
      )}
      {historique.length > 0 && (
        <>
          <h4 className="sous-titre">Derniers lancers</h4>
          <ul className="historique-lancers">
            {historique.map((l) => (
              <li key={l.id}><span>{l.libelle} <small className="doux">{heure(l.quand)}</small></span><b>{l.total}</b></li>
            ))}
          </ul>
          <p className="doux">Les 20 derniers, effacés au repos long.</p>
        </>
      )}
    </Feuille>
  )
}

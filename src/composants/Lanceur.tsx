// Lancer depuis une feuille d'info : d20 (normal, avantage, désavantage) et dés de dégâts ou de soins.
import { useState } from 'react'
import { lancer } from '../etat/magasin'
import { signe } from '../regles/caracteristiques'
import { formuleCritique, lancerD20, lancerFormule, type Mode } from '../regles/des'
import { Bouton, Segmente } from './ui'

export function JetD20({ libelle, bonus }: { libelle: string; bonus: number }) {
  const [mode, setMode] = useState<Mode>('normal')
  const [res, setRes] = useState<{ des: number[]; garde: number } | null>(null)
  const garde = res ? res.des[res.garde] : 0
  return (
    <div className="lanceur">
      <Segmente libelle="Mode du jet" valeur={mode} onChange={(m) => { setMode(m); setRes(null) }}
        options={[{ id: 'normal', libelle: 'Normal' }, { id: 'avantage', libelle: 'Avantage' }, { id: 'desavantage', libelle: 'Désavantage' }]} />
      {res && (
        <div className="resultat" aria-live="polite">
          <div className="des">
            {res.des.map((d, i) => (
              <span key={i} className={`de-jete${res.des.length > 1 ? (i === res.garde ? ' garde' : ' ecarte') : ''}${d === 20 ? ' vingt' : ''}`}>{d}</span>
            ))}
            <span className="chiffre-m doux">{signe(bonus)}</span>
          </div>
          <div className="total"><span className="chiffre-xl">{garde + bonus}</span>
            <span className="doux">{garde === 20 ? '20 naturel !' : garde === 1 ? '1 naturel…' : libelle}</span></div>
        </div>
      )}
      <Bouton variante="plein" large icone="d20" onClick={() => setRes(lancerD20(mode, lancer))}>
        {res ? 'Relancer' : `Lancer le d20 ${signe(bonus)}`}
      </Bouton>
    </div>
  )
}

export function JetDes({ formule, libelle, critique = false }: { formule: string; libelle: string; critique?: boolean }) {
  const [res, setRes] = useState<ReturnType<typeof lancerFormule> | null>(null)
  const [crit, setCrit] = useState(false)
  const f = crit ? formuleCritique(formule) : formule
  return (
    <div className="lanceur">
      {res && (
        <div className="resultat" aria-live="polite">
          <div className="des">
            {res.des.map((d, i) => <span key={i} className="de-jete petit">{d.valeur}</span>)}
            {res.fixe !== 0 && <span className="chiffre-m doux">{signe(res.fixe)}</span>}
          </div>
          <div className="total"><span className="chiffre-xl">{Math.max(0, res.total)}</span><span className="doux">{libelle}</span></div>
        </div>
      )}
      <div className="grille-2">
        <Bouton variante="contour" icone="d20" onClick={() => { setCrit(false); setRes(lancerFormule(formule, lancer)) }}>{formule}</Bouton>
        {critique && <Bouton variante="discret" onClick={() => { setCrit(true); setRes(lancerFormule(formuleCritique(formule), lancer)) }}>Critique</Bouton>}
      </div>
      {crit && res && <p className="doux">Coup critique : dés doublés ({f}).</p>}
    </div>
  )
}

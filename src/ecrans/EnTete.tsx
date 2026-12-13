import { useState, type ReactNode } from 'react'
import { Icone } from '../composants/Icone'
import { Feuille } from '../composants/ui'
import { JetD20 } from '../composants/Lanceur'
import { usePerso } from '../etat/magasin'

export function EnTete({ sous, droite }: { sous?: ReactNode; droite?: ReactNode }) {
  const p = usePerso()
  const [de, setDe] = useState(false)
  const n = p.niveaux[0]
  return (
    <header className="entete">
      <div className="avatar" aria-hidden="true">{p.nom[0]}</div>
      <div>
        <h1>{p.nom}</h1>
        <p>{sous ?? `Clerc ${n.niveau} · Humain${n.sousClasse ? ' · Domaine de la Vie' : ''}`}</p>
      </div>
      {droite ?? <button className="rond" aria-label="Lancer un dé" onClick={() => setDe(true)}><Icone nom="d20" /></button>}
      {de && <Feuille titre="Lancer un d20" onFermer={() => setDe(false)}><JetD20 libelle="d20" bonus={0} /></Feuille>}
    </header>
  )
}

export function SousEcran({ titre, onRetour, children }: { titre: string; onRetour: () => void; children: ReactNode }) {
  return (
    <>
      <header className="entete">
        <button className="rond" aria-label="Retour" onClick={onRetour}><Icone nom="retour" /></button>
        <div><h1>{titre}</h1></div>
      </header>
      <main className="contenu">{children}</main>
    </>
  )
}

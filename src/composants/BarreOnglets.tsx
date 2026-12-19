import { Icone, type NomIcone } from './Icone'
import './BarreOnglets.css'

export type Onglet = 'combat' | 'fiche' | 'capacites' | 'sorts' | 'sac' | 'plus'

const ONGLETS: { id: Onglet; libelle: string; icone: NomIcone }[] = [
  { id: 'combat', libelle: 'Combat', icone: 'bouclier' },
  { id: 'fiche', libelle: 'Fiche', icone: 'parchemin' },
  { id: 'capacites', libelle: 'Capacités', icone: 'etoile' },
  { id: 'sorts', libelle: 'Sorts', icone: 'etincelle' },
  { id: 'sac', libelle: 'Sac', icone: 'sac' },
  { id: 'plus', libelle: 'Plus', icone: 'plus' },
]

export function BarreOnglets({ actif, onChange }: { actif: Onglet; onChange: (o: Onglet) => void }) {
  return (
    <nav className="barre-onglets" aria-label="Onglets">
      {ONGLETS.map((o) => (
        <button key={o.id} aria-current={o.id === actif ? 'page' : undefined} onClick={() => onChange(o.id)}>
          <Icone nom={o.icone} taille={24} />
          <span>{o.libelle}</span>
        </button>
      ))}
    </nav>
  )
}

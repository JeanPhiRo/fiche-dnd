import { useEffect, useState } from 'react'
import { BarreOnglets, type Onglet } from './composants/BarreOnglets'
import { Icone } from './composants/Icone'
import { Installer } from './composants/Installer'
import './App.css'

const TITRES: Record<Onglet, string> = { combat: 'Combat', fiche: 'Fiche', sorts: 'Sorts', sac: 'Sac', plus: 'Plus' }

// Étape 1 du POC : le socle. Les écrans arrivent à l'étape 5.
export function App() {
  const [onglet, setOnglet] = useState<Onglet>('combat')
  const [enLigne, setEnLigne] = useState(navigator.onLine)
  const [persistant, setPersistant] = useState<boolean | null>(null)

  useEffect(() => {
    const maj = () => setEnLigne(navigator.onLine)
    addEventListener('online', maj)
    addEventListener('offline', maj)
    void navigator.storage?.persisted?.().then(setPersistant)
    return () => {
      removeEventListener('online', maj)
      removeEventListener('offline', maj)
    }
  }, [])

  return (
    <div className="app">
      <header className="entete">
        <div className="pastille" aria-hidden="true">D</div>
        <div>
          <h1>Fiche D&amp;D</h1>
          <p>{TITRES[onglet]} · socle du POC</p>
        </div>
        <span className="de"><Icone nom="d20" /></span>
      </header>
      <main className="contenu">
        <section className="carte">
          <h2>Le socle fonctionne</h2>
          <ul>
            <li><b>Réseau</b> : {enLigne ? 'en ligne' : 'hors ligne'}</li>
            <li><b>Stockage persistant</b> : {persistant === null ? 'inconnu' : persistant ? 'accordé' : 'pas encore accordé'}</li>
            <li><b>Version</b> : {__VERSION__}</li>
          </ul>
          <Installer />
          <p className="note">Installe l'app sur l'écran d'accueil, passe en mode avion et rouvre-la : cette page doit s'afficher.</p>
          <p className="chiffres" aria-label="Exemple de chiffres">0 1 2 3 4 5 6 7 8 9</p>
        </section>
      </main>
      <BarreOnglets actif={onglet} onChange={setOnglet} />
    </div>
  )
}

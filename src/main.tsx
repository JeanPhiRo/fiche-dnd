import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/polices.css'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './App'

// Stockage persistant : demande au navigateur de ne pas effacer les fiches (analyse technique, Stockage).
if (navigator.storage?.persist) {
  void navigator.storage.persist()
}

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

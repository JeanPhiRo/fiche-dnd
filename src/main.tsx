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

// Retour JeanPhi du 2026-12-18 : dans un champ de chiffres, le curseur se place derrière le chiffre, pour l'effacer facilement.
// Après le toucher (qui pose lui aussi le curseur), d'où le délai. Un champ type="number" refuse setSelectionRange : on l'ignore.
document.addEventListener('focusin', (e) => {
  const el = e.target
  if (!(el instanceof HTMLInputElement) || !/^(numeric|decimal)$/.test(el.inputMode) || el.type === 'number') return
  setTimeout(() => { if (document.activeElement === el) { const n = el.value.length; el.setSelectionRange(n, n) } }, 0)
})

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

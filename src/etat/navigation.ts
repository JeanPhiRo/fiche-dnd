// Retour JeanPhi du 2026-12-21 : toucher le portrait de l'en-tête ouvre Notes et bio.
// App fournit l'action ; null hors de l'app (pages cachées, tests).
import { createContext, useContext } from 'react'

export const VersBio = createContext<(() => void) | null>(null)
export const useVersBio = () => useContext(VersBio)

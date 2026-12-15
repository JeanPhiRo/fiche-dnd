// Export et import de fichiers .json, partagés par Mes personnages et Réglages.
import { useRef } from 'react'
import { depot } from '../../etat/magasin'
import { nomFichier, type Sauvegarde } from '../../donnees/depot'

export async function partager(s: Sauvegarde) {
  const nom = nomFichier(s)
  const fichier = new File([JSON.stringify(s, null, 2)], nom, { type: 'application/json' })
  if (navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: nom }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(fichier)
  a.download = nom
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export const ilYa = (iso: string) => {
  const j = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`
}

export function useImport(apres: (msg: string) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const champ = (
    <input ref={ref} type="file" accept=".json,application/json" hidden onChange={async (e) => {
      const f = e.target.files?.[0]
      e.target.value = ''
      if (!f) return
      const r = await depot.importer(await f.text())
      apres(r.ok ? `${r.ajoutes.length} personnage${r.ajoutes.length > 1 ? 's' : ''} importé${r.ajoutes.length > 1 ? 's' : ''}.` : r.erreur)
    }} />
  )
  return { champ, ouvrir: () => ref.current?.click() }
}

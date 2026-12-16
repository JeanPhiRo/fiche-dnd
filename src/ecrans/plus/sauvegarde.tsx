// Export et import de fichiers .json, partagés par Mes personnages et Réglages.
import { useRef, useState } from 'react'
import { Bouton, Feuille } from '../../composants/ui'
import { appliquerPacks, depot, useMagasin } from '../../etat/magasin'
import { nomFichier, type Sauvegarde } from '../../donnees/depot'

const message = (n: number) => `${n} personnage${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}.`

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

// Import : le fichier est vérifié ; si un personnage existe déjà, on demande « Garder les deux » (défaut) ou « Remplacer ».
export function useImport(apres: (msg: string, erreur?: boolean) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const [attente, setAttente] = useState<{ s: Sauvegarde; doublons: string[] } | null>(null)
  const finir = async (s: Sauvegarde, mode: 'garder' | 'remplacer') => {
    setAttente(null)
    const ids = await depot.ajouterImport(s, mode)
    await appliquerPacks()
    // La fiche ouverte vient d'être remplacée : on la relit.
    const ouvert = useMagasin.getState().personnage?.id
    if (ouvert && ids.includes(ouvert)) await useMagasin.getState().ouvrir(ouvert)
    apres(message(ids.length))
  }
  const champ = (
    <>
      <input ref={ref} type="file" accept=".json,application/json" hidden onChange={async (e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        const r = await depot.lireImport(await f.text())
        if (!r.ok) return apres(r.erreur, true)
        if (r.doublons.length) setAttente({ s: r.sauvegarde, doublons: r.doublons })
        else await finir(r.sauvegarde, 'garder')
      }} />
      {attente && (
        <Feuille titre="Déjà sur ce téléphone" onFermer={() => setAttente(null)}
          pied={<div className="grille-1">
            <Bouton variante="plein" large onClick={() => finir(attente.s, 'garder')}>Garder les deux</Bouton>
            <Bouton large onClick={() => finir(attente.s, 'remplacer')}>Remplacer {attente.doublons.length > 1 ? 'les fiches actuelles' : 'la fiche actuelle'}</Bouton>
          </div>}>
          <p>{attente.doublons.join(', ')} {attente.doublons.length > 1 ? 'existent' : 'existe'} déjà dans l’app.</p>
          <p className="doux">« Garder les deux » ajoute la fiche du fichier sous le nom « … (import) », sans rien toucher. « Remplacer » écrase la fiche actuelle par celle du fichier : ce qui a changé depuis l’export sera perdu.</p>
        </Feuille>
      )}
    </>
  )
  return { champ, ouvrir: () => ref.current?.click() }
}

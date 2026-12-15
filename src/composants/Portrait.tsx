// Lot 6a : portrait facultatif d'un personnage ou d'un compagnon. L'image est réduite dans le téléphone
// (512 px au plus, JPEG) avant d'être enregistrée dans le magasin portraits ; elle ne part nulle part ailleurs.
import { useRef, useState } from 'react'
import { usePortrait } from './usePortrait'
export { usePortrait }
import { depot } from '../etat/magasin'
import { Bouton } from './ui'

export async function reduireImage(f: File, cote = 512): Promise<string> {
  const bmp = await createImageBitmap(f)
  const r = Math.min(1, cote / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * r)
  c.height = Math.round(bmp.height * r)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8)
}

// Choisir, changer ou retirer un portrait. onChange reçoit le nouvel identifiant (ou undefined).
export function ChoixPortrait({ id, nom, onChange }: { id?: string; nom: string; onChange: (id: string | undefined) => void }) {
  const image = usePortrait(id)
  const ref = useRef<HTMLInputElement>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const choisir = async (f?: File) => {
    if (!f) return
    try {
      const nouvel = await depot.enregistrerPortrait(await reduireImage(f))
      if (id) void depot.supprimerPortrait(id)
      setErreur(null)
      onChange(nouvel)
    } catch { setErreur('Cette image ne peut pas être lue. Essaie une photo JPEG ou PNG.') }
  }
  return (
    <div className="choix-portrait">
      {image ? <img src={image} alt={`Portrait de ${nom || 'ce personnage'}`} /> : <div className="portrait-vide" aria-hidden="true">{(nom || '?')[0]}</div>}
      <div className="pile">
        <Bouton onClick={() => ref.current?.click()}>{image ? 'Changer le portrait' : 'Ajouter un portrait'}</Bouton>
        {image && <button className="lien" onClick={() => { if (id) void depot.supprimerPortrait(id); onChange(undefined) }}>Retirer le portrait</button>}
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { void choisir(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}

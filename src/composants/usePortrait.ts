// Lit un portrait du magasin (gardé en mémoire une fois lu).
import { useEffect, useState } from 'react'
import { depot } from '../etat/magasin'

const caches = new Map<string, string>()

export function usePortrait(id?: string | null): string | null {
  const [image, setImage] = useState<string | null>(id ? caches.get(id) ?? null : null)
  useEffect(() => {
    let actif = true
    if (!id) { setImage(null); return }
    if (caches.has(id)) { setImage(caches.get(id)!); return }
    void depot.portrait(id).then((x) => { if (x) caches.set(id, x); if (actif) setImage(x) })
    return () => { actif = false }
  }, [id])
  return image
}


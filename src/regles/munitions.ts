// Retour JeanPhi du 2026-12-21 : pour un arc, une arbalète ou une fronde, on suit le nombre de munitions.
// Les munitions sont un objet du Sac (« Flèches », « Carreaux »…) ; la ligne de l'arme les retrouve par leur nom.
import type { Personnage } from '../donnees/personnage'
import type { Arme } from '../referentiel/schemas'

const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// « Munitions (portée 24/96 ; flèches) » → « flèches ».
export const typeMunitions = (a: Arme) => a.proprietes.map((x) => x.match(/^Munitions\b[^;]*;\s*([^)]+)\)/)?.[1]?.trim()).find(Boolean)

// L'objet du Sac qui porte ces munitions : son nom commence comme le type (« Billes de fronde » pour « billes »).
export const objetMunitions = (p: Personnage, type: string) => {
  const t = simple(type).slice(0, 5)
  return p.objets.find((o) => simple(o.nom).startsWith(t))
}

export const nombreMunitions = (p: Personnage, type: string) => objetMunitions(p, type)?.quantite ?? 0

// Change le nombre de munitions ; crée l'objet dans le Sac s'il n'existe pas encore (l'objet reste à 0).
export function changerMunitions(p: Personnage, type: string, quantite: number): Personnage {
  const q = Math.max(0, Math.round(quantite))
  const o = objetMunitions(p, type)
  if (o) return { ...p, objets: p.objets.map((x) => (x.id === o.id ? { ...x, quantite: q } : x)) }
  const nom = type.charAt(0).toUpperCase() + type.slice(1)
  const id = `o_mun_${simple(type).replace(/[^a-z]/g, '')}_${Date.now().toString(36)}`
  return { ...p, objets: [...p.objets, { id, ref: null, nom, quantite: q, place: 'sac', poidsKg: 0.0375 }] }
}

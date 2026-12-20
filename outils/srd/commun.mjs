// Outils communs à l'extraction du SRD 5.2.1 FR (texte tiré du PDF officiel, CC-BY-4.0).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const SOURCE = new URL('../source/FR_SRD_CC_v5.2.1.txt', import.meta.url)
export const SORTIE = new URL('../../referentiel/', import.meta.url)
mkdirSync(new URL('textes/', SORTIE), { recursive: true })
mkdirSync(new URL('classes/', SORTIE), { recursive: true })
mkdirSync(new URL('sous-classes/', SORTIE), { recursive: true })

// Nettoyage : retire les pieds de page « 144 Document de Référence du Système 5.2.1 » et les lignes vides.
export const lignes = readFileSync(SOURCE, 'utf8')
  .split('\n')
  .map((l) => l.replace(/\r$/, '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/[  ]/g, ' ').replace(/^\s+/, ''))
  .filter((l) => l.trim() !== '' && !/^\d+ Document de Référence du Système 5\.2\.1\s*$/.test(l))

// Recolle des lignes coupées : « … du 3e » + « , 4e ou 5e niveau ».
export function recoller(morceaux) {
  let t = ''
  for (const m of morceaux) {
    const x = m.trim()
    if (!t) t = x
    else if (/^[.,;:)]/.test(x)) t += x
    else t += ' ' + x
  }
  return t.replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim()
}

export const slug = (s) =>
  s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const ecrire = (nom, donnees) => {
  writeFileSync(new URL(nom, SORTIE), JSON.stringify(donnees, null, 2) + '\n')
  console.log(`${nom} : ${Array.isArray(donnees) ? donnees.length : Object.keys(donnees).length} éléments`)
}

// Index de la première ligne égale à `texte` (après `depuis`) ; erreur si absente : l'extraction ne doit jamais deviner.
export function ligne(texte, depuis = 0, commence = false) {
  const i = lignes.findIndex((l, k) => k >= depuis && (commence ? l.startsWith(texte) : l.trim() === texte))
  if (i < 0) throw new Error(`Repère introuvable dans le SRD : « ${texte} »`)
  return i
}

// Lignes entre deux repères (le premier exclu).
export const entre = (debut, fin, depuis = 0) => {
  const d = ligne(debut, depuis)
  return lignes.slice(d + 1, ligne(fin, d + 1))
}

// Découpe un bloc « Titre. texte… » en entrées, d'après une liste de titres connus (dans l'ordre du livre).
export function parTitres(bloc, titres) {
  const texte = recoller(bloc)
  const res = {}
  titres.forEach((t, i) => {
    const d = texte.indexOf(`${t}. `)
    if (d < 0) throw new Error(`Titre introuvable : « ${t} »`)
    const suivants = titres.slice(i + 1).map((s) => texte.indexOf(`${s}. `, d + 1)).filter((x) => x > d)
    const f = suivants.length ? Math.min(...suivants) : texte.length
    res[t] = texte.slice(d + t.length + 2, f).trim()
  })
  return res
}

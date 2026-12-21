// Lancer de dés : formules « 2d8 + 6 », d20 avec avantage ou désavantage.
export type Tirage = (faces: number) => number

export function lancerFormule(formule: string, tirer: Tirage): { des: { faces: number; valeur: number }[]; fixe: number; total: number } {
  const des: { faces: number; valeur: number }[] = []
  let fixe = 0
  for (const m of formule.replace(/−/g, '-').replace(/\s+/g, '').matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
    const s = m[1] === '-' ? -1 : 1
    if (m[3]) for (let i = 0; i < Number(m[2]); i++) des.push({ faces: Number(m[3]), valeur: tirer(Number(m[3])) })
    else fixe += s * Number(m[2])
  }
  return { des, fixe, total: des.reduce((t, d) => t + d.valeur, 0) + fixe }
}

// Relance des 1 (don « Guérisseur ») : chaque dé tombé sur 1 est relancé une fois, et on garde le nouveau résultat.
export function relancerLesUns<R extends { des: { faces: number; valeur: number }[]; total: number }>(r: R, tirer: Tirage): R & { relances: { avant: number; apres: number }[] } {
  const relances: { avant: number; apres: number }[] = []
  const des = r.des.map((d) => { if (d.valeur !== 1) return d; const v = tirer(d.faces); relances.push({ avant: 1, apres: v }); return { ...d, valeur: v } })
  return { ...r, des, total: r.total + relances.reduce((t, x) => t + x.apres - x.avant, 0), relances }
}

// Coup critique : on double les dés, pas le bonus fixe.
export const formuleCritique = (formule: string) => formule.replace(/(\d+)d(\d+)/g, (_, n, f) => `${Number(n) * 2}d${f}`)

export type Mode = 'normal' | 'avantage' | 'desavantage'
export function lancerD20(mode: Mode, tirer: Tirage): { des: number[]; garde: number } {
  const a = tirer(20)
  if (mode === 'normal') return { des: [a], garde: 0 }
  const b = tirer(20)
  return { des: [a, b], garde: (mode === 'avantage' ? b > a : b < a) ? 1 : 0 }
}

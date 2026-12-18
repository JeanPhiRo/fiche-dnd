// Retour JeanPhi du 2026-12-17 : ouvrir, masquer ou choisir ne doit jamais faire sauter l'écran.
// L'élément touché reste à sa place (ce qui se ferme au-dessus ne le déplace pas) et garde le focus.
// Après le changement : 'haut' le monte en haut de la zone (ouverture d'un texte),
// 'visible' le ramène dans l'écran s'il en est sorti (texte replié), false le laisse où il est.
export type Apres = 'haut' | 'visible' | false

function zoneDefilante(el: HTMLElement): HTMLElement {
  for (let x = el.parentElement; x; x = x.parentElement) {
    const o = getComputedStyle(x).overflowY
    if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement
}

export function garderEnPlace(el: HTMLElement, apres: Apres | boolean, changer: () => void, focus: HTMLElement = el) {
  const mode: Apres = apres === true ? 'haut' : apres
  const avant = el.getBoundingClientRect().top
  changer()
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!el.isConnected) return
    zoneDefilante(el).scrollBy({ top: el.getBoundingClientRect().top - avant })
    if (mode === 'haut') el.scrollIntoView({ block: 'start', behavior: 'smooth' })
    if (mode === 'visible') el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    if (focus.isConnected) focus.focus({ preventScroll: true })
  }))
}

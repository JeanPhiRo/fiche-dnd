// Lot 6c (accessibilité) : zone lue par les lecteurs d'écran (TalkBack, VoiceOver) pour annoncer
// un résultat qui change sans que le focus bouge : jet de dé, points de vie.
let zone: HTMLElement | null = null
export function annoncer(texte: string) {
  if (!zone) {
    zone = document.createElement('div')
    zone.className = 'sr-only'
    zone.setAttribute('aria-live', 'polite')
    document.body.append(zone)
  }
  const z = zone
  z.textContent = ''
  setTimeout(() => { z.textContent = texte }, 50) // vider puis remplir : le même texte est relu
}

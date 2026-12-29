// Retour JeanPhi du 2026-12-18 : une petite fanfare (« ta-ta-ta-taaa », proposition B) quand le dé tombe sur 20.
// Seulement sur un 20 naturel tiré par l'app (pas un total de 20, pas les vrais dés saisis à la main).
// Le son est fabriqué ici (Web Audio) : pas de fichier, rien à télécharger, marche hors ligne.
// Réglages › « Son du 20 naturel » le coupe (allumé par défaut).
// 2026-12-29 : un trombone triste (proposition B) sur un 1 naturel, avec son propre interrupteur.
// Les deux sons ne jouent que pour un jet d'attaque (arme, mains nues, sort) : ni tests, ni sauvegardes, ni initiative,
// ni jets contre la mort, ni lanceur libre.
import { useMagasin } from '../etat/magasin'

let ctx: AudioContext | null = null

function noteCuivre(c: AudioContext, dest: AudioNode, f: number, t: number, duree: number) {
  const o = c.createOscillator(), o2 = c.createOscillator(), filtre = c.createBiquadFilter(), g = c.createGain()
  o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.004
  filtre.type = 'lowpass'; filtre.Q.value = 2
  filtre.frequency.setValueAtTime(600, t); filtre.frequency.linearRampToValueAtTime(2600, t + 0.05); filtre.frequency.linearRampToValueAtTime(1500, t + duree)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03)
  g.gain.setValueAtTime(0.22, t + duree - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(filtre); o2.connect(filtre); filtre.connect(g).connect(dest)
  o.start(t); o2.start(t); o.stop(t + duree + 0.02); o2.stop(t + duree + 0.02)
}

// Trombone en sourdine : le filtre s'ouvre puis se ferme (« wah ») ; la dernière note tremble et glisse vers le bas.
function noteWah(c: AudioContext, dest: AudioNode, f: number, t: number, duree: number, derniere = false) {
  const o = c.createOscillator(), filtre = c.createBiquadFilter(), g = c.createGain(), fin = t + duree
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.06)
  filtre.type = 'lowpass'; filtre.Q.value = 5
  filtre.frequency.setValueAtTime(350, t); filtre.frequency.linearRampToValueAtTime(1700, t + 0.1); filtre.frequency.linearRampToValueAtTime(500, fin)
  if (derniere) {
    const v = c.createOscillator(), p = c.createGain()
    v.frequency.value = 6; p.gain.setValueAtTime(0, t); p.gain.linearRampToValueAtTime(9, t + 0.3)
    v.connect(p).connect(o.frequency); v.start(t); v.stop(fin)
    o.frequency.setValueAtTime(f, t + duree * 0.5); o.frequency.exponentialRampToValueAtTime(f * 0.84, fin)
  }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.34, t + 0.04)
  g.gain.setValueAtTime(0.34, fin - (derniere ? 0.3 : 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, fin)
  o.connect(filtre).connect(g).connect(dest); o.start(t); o.stop(fin)
}

function jouer(partition: (c: AudioContext, sortie: AudioNode, t: number) => void) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const c = ctx, sortie = c.createGain(), t = c.currentTime + 0.02
    sortie.gain.value = 0.5; sortie.connect(c.destination)
    partition(c, sortie, t)
  } catch { /* pas de son possible (navigateur sans Web Audio) : on n'insiste pas */ }
}

export const jouerFanfare = () => jouer((c, s, t) => {
  for (const x of [0, 0.13, 0.26]) noteCuivre(c, s, 392, t + x, 0.11)
  noteCuivre(c, s, 523.25, t + 0.39, 0.7); noteCuivre(c, s, 659.25, t + 0.39, 0.7)
})

export const jouerTrombone = () => jouer((c, s, t) => {
  [293.66, 277.18, 261.63].forEach((f, i) => noteWah(c, s, f, t + i * 0.27, 0.25))
  noteWah(c, s, 246.94, t + 0.81, 0.9, true)
})

/** Le son du d20 gardé d'une attaque, s'il en a un : fanfare sur 20, trombone triste sur 1 (chacun selon son réglage). */
export function sonAttaque(naturel: number) {
  const prm = useMagasin.getState().parametres
  if (naturel === 20 && prm.sonVingt !== false) jouerFanfare()
  if (naturel === 1 && prm.sonUn !== false) jouerTrombone()
}

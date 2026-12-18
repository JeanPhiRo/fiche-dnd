// Retour JeanPhi du 2026-12-18 : une petite fanfare (« ta-ta-ta-taaa », proposition B) quand le dé tombe sur 20.
// Seulement sur un 20 naturel tiré par l'app (pas un total de 20, pas les vrais dés saisis à la main).
// Le son est fabriqué ici (Web Audio) : pas de fichier, rien à télécharger, marche hors ligne.
// Réglages › « Son du 20 naturel » le coupe (allumé par défaut).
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

export function jouerFanfare() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const c = ctx, sortie = c.createGain(), t = c.currentTime + 0.02
    sortie.gain.value = 0.5; sortie.connect(c.destination)
    noteCuivre(c, sortie, 392, t, 0.11); noteCuivre(c, sortie, 392, t + 0.13, 0.11); noteCuivre(c, sortie, 392, t + 0.26, 0.11)
    noteCuivre(c, sortie, 523.25, t + 0.39, 0.7); noteCuivre(c, sortie, 659.25, t + 0.39, 0.7)
  } catch { /* pas de son possible (navigateur sans Web Audio) : on n'insiste pas */ }
}

/** Joue la fanfare si le réglage l'autorise. */
export function sonVingt() {
  if (useMagasin.getState().parametres.sonVingt !== false) jouerFanfare()
}

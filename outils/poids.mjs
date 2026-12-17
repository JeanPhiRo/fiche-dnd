// Contrôle du poids au démarrage : ce que le téléphone télécharge avant d'afficher Combat.
// Échoue (et bloque la publication) au-delà de LIMITE ko compressés.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const LIMITE = 160 // relevée de 150 à 160 ko au lot 7 (décision du 16/12/2026)
const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const base = html.match(/src="([^"]*\/)assets\//)?.[1] ?? '/'
const fichiers = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => m[1].slice(base.length))
let total = 0
for (const f of fichiers) {
  const ko = gzipSync(readFileSync(new URL(f, dist))).length / 1024
  total += ko
  console.log(`${f.padEnd(40)} ${ko.toFixed(1)} ko`)
}
console.log(`Démarrage : ${total.toFixed(1)} ko compressés (limite ${LIMITE} ko)`)
if (total > LIMITE) {
  console.error('Trop lourd au démarrage : charger à la demande ce qui n’est pas utile au premier écran.')
  process.exit(1)
}

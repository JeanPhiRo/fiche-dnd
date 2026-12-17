// Lot 8a : extrait paladin, rôdeur, druide et barde du SRD sans relancer toute l'extraction.
// Les textes déjà présents dans referentiel/textes/classes.json (retouchés à la main) ne sont jamais écrasés.
// Usage : node outils/classes-lot8.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { classe } from './srd/classes.mjs'
import { BARDE, DRUIDE, PALADIN, RODEUR } from './srd/definitions.mjs'
import { ecrire } from './srd/commun.mjs'

const lire = (f) => JSON.parse(readFileSync(new URL(`../referentiel/${f}`, import.meta.url), 'utf8'))
const { equipementDepart, catalogue } = await import('./srd/equipement.mjs')
const catal = catalogue([lire('armes.json'), lire('armures.json'), lire('equipement.json')])
// Ce que le texte du SRD dit d'une façon que l'extraction générique ne lit pas.
function corriger({ classe: k }) {
  // Paladin et rôdeur : 2 bottes d'arme dès le niveau 1, sans colonne dans la table.
  if (k.id === 'paladin' || k.id === 'rodeur') for (const r of k.progression) r.colonnes['bottes-d-arme'] = 2
  // Barde : maîtrise de 3 instruments de musique (un seul objet générique dans le référentiel).
  if (k.id === 'barde') k.maitrises.outils = ['instrument-de-musique']
  // Barde : Expertise au niveau 2, puis deux compétences de plus au niveau 9 (même section de texte).
  if (k.id === 'barde') {
    const i = k.aptitudes.findIndex((a) => a.id === 'expertise')
    k.aptitudes.splice(k.aptitudes.findIndex((a) => a.niveau > 9), 0, { ...k.aptitudes[i], id: 'expertise-9', niveau: 9 })
    for (const x of k.progression[8].aptitudes) if (x.id === 'expertise') x.id = 'expertise-9'
  }
}
const textesFichier = new URL('../referentiel/textes/classes.json', import.meta.url)
const textes = JSON.parse(readFileSync(textesFichier, 'utf8'))
for (const def of [BARDE, DRUIDE, PALADIN, RODEUR]) {
  const c = classe(def)
  corriger(c)
  c.classe.equipement = Object.fromEntries(Object.entries(c.classe.equipement).map(([k, t]) => [k, equipementDepart(t, catal)]))
  // Barde : « instrument de musique de votre choix » = l'instrument générique du référentiel.
  if (def.id === 'barde') c.classe.equipement.A = c.classe.equipement.A.map((l) => (l.nom ? { ref: 'instrument-de-musique', quantite: 1 } : l))
  ecrire(`classes/${def.id}.json`, c.classe)
  ecrire(`sous-classes/${def.sousClasse.id}.json`, c.sousClasse)
  if (def.id === 'barde') c.textes['barde:expertise-9'] = c.textes['barde:expertise']
  for (const [k, v] of Object.entries(c.textes)) if (!(k in textes)) textes[k] = v
}
writeFileSync(textesFichier, JSON.stringify(textes, null, 2) + '\n')

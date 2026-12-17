// Lot 7 : extrait barbare, moine et roublard du SRD sans relancer toute l'extraction.
// Les textes déjà présents dans referentiel/textes/classes.json (retouchés à la main) ne sont jamais écrasés.
// Usage : node outils/classes-lot7.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { classe } from './srd/classes.mjs'
import { BARBARE, MOINE, ROUBLARD } from './srd/definitions.mjs'
import { ecrire } from './srd/commun.mjs'

const lire = (f) => JSON.parse(readFileSync(new URL(`../referentiel/${f}`, import.meta.url), 'utf8'))
const { equipementDepart, catalogue } = await import('./srd/equipement.mjs')
const catal = catalogue([lire('armes.json'), lire('armures.json'), lire('equipement.json')])
// Ce que le texte du SRD dit d'une façon que l'extraction générique ne lit pas.
function corriger({ classe: k }) {
  // Armes de guerre restreintes : « dotées de la propriété Légère » (moine), « Finesse ou Légère » (roublard).
  if (k.id === 'moine') { k.maitrises.armes = ['courantes', 'guerre-legere']; k.outilAuChoix = 'artisan-ou-instrument' }
  // Expertise : deux compétences au niveau 1, deux de plus au niveau 6 (même section de texte).
  if (k.id === 'roublard') {
    const i = k.aptitudes.findIndex((a) => a.id === 'expertise')
    k.aptitudes.splice(k.aptitudes.findIndex((a) => a.niveau > 6), 0, { ...k.aptitudes[i], id: 'expertise-6', niveau: 6 })
    for (const a of k.progression[5].aptitudes) if (a.id === 'expertise') a.id = 'expertise-6'
  }
  if (k.id === 'roublard') { k.maitrises.armes = ['courantes', 'guerre-finesse-legere']; k.maitrises.outils = ['outils-de-voleur'] }
}
const textesFichier = new URL('../referentiel/textes/classes.json', import.meta.url)
const textes = JSON.parse(readFileSync(textesFichier, 'utf8'))
for (const def of [BARBARE, MOINE, ROUBLARD]) {
  const c = classe(def)
  corriger(c)
  c.classe.equipement = Object.fromEntries(Object.entries(c.classe.equipement).map(([k, t]) => [k, equipementDepart(t, catal)]))
  // Moine : « Outils d'artisan ou instrument choisis pour la maîtrise d'outils ci-dessus » = l'objet choisi à la création.
  if (def.id === 'moine') c.classe.equipement.A = c.classe.equipement.A.map((l) => (l.nom ? { ref: '@outil-de-classe', quantite: 1 } : l))
  ecrire(`classes/${def.id}.json`, c.classe)
  ecrire(`sous-classes/${def.sousClasse.id}.json`, c.sousClasse)
  if (def.id === 'roublard') c.textes['roublard:expertise-6'] = c.textes['roublard:expertise']
  for (const [k, v] of Object.entries(c.textes)) if (!(k in textes)) textes[k] = v
}
writeFileSync(textesFichier, JSON.stringify(textes, null, 2) + '\n')

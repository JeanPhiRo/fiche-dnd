// Génère src/styles/tokens.css à partir de src/styles/tokens.json (design system « Fiche D&D »).
import { readFileSync, writeFileSync } from 'node:fs'
const t = JSON.parse(readFileSync(new URL('../src/styles/tokens.json', import.meta.url)))
const theme = (id) => [
  ...t.color.tokens.map((x) => `  --${x.name}: ${x.value[id]};`),
  ...t.shadow.tokens.map((x) => `  --${x.name}: ${x.value[id]};`),
].join('\n')
const fixes = [
  ...t.spacing.tokens.map((x) => `  --${x.name}: ${x.value};`),
  ...t.radius.tokens.map((x) => `  --${x.name}: ${x.value};`),
  `  --police-titre: "Chiffres", ${t.type.families.titre};`,
  `  --police-texte: ${t.type.families.texte};`,
].join('\n')
const css = `/* Fichier généré par outils/tokens.mjs : ne pas modifier à la main. */
:root {
${fixes}
${theme('clair')}
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='clair']) {
${theme('sombre')}
    color-scheme: dark;
  }
}
:root[data-theme='sombre'], .theme-sombre {
${theme('sombre')}
  color-scheme: dark;
}
/* Pour montrer les deux thèmes côte à côte (page Composants). */
.theme-clair {
${theme('clair')}
  color-scheme: light;
}
`
writeFileSync(new URL('../src/styles/tokens.css', import.meta.url), css)
console.log('tokens.css écrit')

// Extraction du SRD 5.2.1 FR (texte tiré du PDF officiel, CC-BY-4.0) vers referentiel/*.json.
// Usage : node outils/extraire-srd.mjs
// Extrait : sorts, armes, armures, états, classes et sous-classes, historiques, espèces, dons, langues, équipement.
// Seules les compétences (referentiel/competences.json et leur description dans textes/competences.json)
// et les corrections de sorts sont saisies à la main.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const SOURCE = new URL('./source/FR_SRD_CC_v5.2.1.txt', import.meta.url)
const SORTIE = new URL('../referentiel/', import.meta.url)
mkdirSync(SORTIE, { recursive: true })

// 1. Nettoyage : retire les pieds de page « 144 Document de Référence du Système 5.2.1 » et les lignes vides.
const lignes = readFileSync(SOURCE, 'utf8')
  .split('\n')
  .map((l) => l.replace(/\r$/, '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/[\u00a0\u202f]/g, ' ').replace(/^\s+/, ''))
  .filter((l) => l.trim() !== '' && !/^\d+ Document de Référence du Système 5\.2\.1\s*$/.test(l))

// Recolle des lignes coupées : « … du 3e » + « , 4e ou 5e niveau » ; « au-delà du 2e » + « . »
function recoller(morceaux) {
  let t = ''
  for (const m of morceaux) {
    const x = m.trim()
    if (!t) t = x
    else if (/^[.,;:)]/.test(x)) t += x
    else t += (m.endsWith(' ') || t.endsWith('-') ? ' ' : ' ') + x
  }
  return t.replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim()
}

const slug = (s) =>
  s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const ecrire = (nom, donnees) => {
  writeFileSync(new URL(nom, SORTIE), JSON.stringify(donnees, null, 2) + '\n')
  console.log(`${nom} : ${Array.isArray(donnees) ? donnees.length : Object.keys(donnees).length} éléments`)
}

// 2. Sorts
const ECOLES = 'Abjuration|Divination|Enchantement|Évocation|Illusion|Invocation|Nécromancie|Transmutation'
const RE_ECOLE = new RegExp(`^(${ECOLES}) (mineure|du (\\d+)(?:er|e) ?niveau) \\(`)
const debuts = []
for (let i = 0; i < lignes.length - 3; i++) {
  const temps = (a) => lignes.slice(a, a + 2).some((l) => l.startsWith('Temps d’incantation'))
  if (RE_ECOLE.test(lignes[i + 1]) && temps(i + 2)) debuts.push(i)
  // nom de sort sur deux lignes (« Détection du poison et » / « des maladies »)
  else if (RE_ECOLE.test(lignes[i + 2]) && temps(i + 3) && /\s$/.test(lignes[i]) && lignes[i].trim().length < 40 && !/[.,:;]$/.test(lignes[i].trim()) && !RE_ECOLE.test(lignes[i + 1])) {
    lignes[i] = lignes[i].trim() + ' ' + lignes[i + 1].trim()
    lignes.splice(i + 1, 1)
    debuts.push(i)
  }
}
const finSorts = lignes.findIndex((l, i) => i > debuts.at(-1) && /^(Glossaire des règles|Règles du jeu)/.test(l))
const sorts = debuts.map((d, k) => {
  const fin = k + 1 < debuts.length ? debuts[k + 1] : finSorts > 0 ? finSorts : d + 40
  const bloc = lignes.slice(d, fin)
  let j = 1
  let entete = bloc[j]
  while (!entete.includes(')') && j < 4) entete += ' ' + bloc[++j].trim()
  const m = entete.match(new RegExp(`^(${ECOLES}) (mineure|du (\\d+)(?:er|e) ?niveau) \\(([^)]+)\\)`))
  const champ = (nom) => {
    const idx = bloc.findIndex((l) => l.startsWith(nom + ' :'))
    if (idx < 0) return null
    let v = bloc[idx].slice(nom.length + 2).trim()
    // une valeur peut déborder sur les lignes suivantes (composantes matérielles longues)
    let k = idx + 1
    while (v.split('(').length > v.split(')').length && k < bloc.length && k < idx + 4) v += ' ' + bloc[k++].trim()
    return v.replace(/\s+/g, ' ')
  }
  const idxDuree = bloc.findIndex((l) => l.startsWith('Durée :'))
  let texte = recoller(bloc.slice(idxDuree + 1))
  const dureeBrute = bloc[idxDuree].slice(8).trim()
  // Paragraphes spéciaux
  const coupe = (marque) => {
    const i = texte.indexOf(marque)
    if (i < 0) return null
    const r = texte.slice(i + marque.length).trim()
    texte = texte.slice(0, i).trim()
    return r
  }
  const superieur = coupe('Emplacement de niveau supérieur.')
  const mineurAmelio = coupe('Amélioration de sort mineur.')
  const nom = bloc[0].trim()
  const composantes = champ('Composantes')
  return {
    id: slug(nom),
    nom,
    niveau: m[2] === 'mineure' ? 0 : Number(m[3]),
    ecole: m[1],
    classes: m[4].split(',').map((c) => c.trim()),
    incantation: champ('Temps d’incantation'),
    portee: champ('Portée'),
    composantes,
    duree: dureeBrute,
    concentration: /^Concentration/.test(dureeBrute),
    rituel: /rituel/i.test(champ('Temps d’incantation') ?? ''),
    texte,
    ...(superieur ? { niveauSuperieur: superieur } : {}),
    ...(mineurAmelio ? { ameliorationMineure: mineurAmelio } : {}),
    calcul: calculer(texte),
  }
})

// Ce que l'app calcule (analyse fonctionnelle) : attaque ou sauvegarde, et dégâts ou soins.
// Détection automatique, à relire ; referentiel/sorts-corrections.json peut la corriger.
function calculer(t) {
  const CARACS = { Force: 'for', Dextérité: 'dex', Constitution: 'con', Intelligence: 'int', Sagesse: 'sag', Charisme: 'cha' }
  const MOD = /^\s*\+ votre modificateur de caractéristique d’incantation/
  const c = { type: 'aucun' }
  const sv = t.match(/jet de sauvegarde (?:de |d’)(Force|Dextérité|Constitution|Intelligence|Sagesse|Charisme)/)
  if (/attaque de sort/.test(t)) c.type = 'attaque'
  else if (sv) {
    c.type = 'sauvegarde'
    c.carac = CARACS[sv[1]]
  }
  const deg = t.match(/(\d+d\d+)( \+ votre modificateur de caractéristique d’incantation)? (?:dégâts|points de dégâts) (?:de |d’)?(\p{L}+)/u)
  const deg2 = t.match(/dégâts (?:de |d’)?(\p{L}+) égaux à (\d+d\d+)/u)
  if (deg) c.degats = { de: deg[1], type: deg[3], modificateur: !!deg[2] }
  else if (deg2) c.degats = { de: deg2[2], type: deg2[1], modificateur: MOD.test(t.slice(deg2.index + deg2[0].length)) }
  const soin = t.match(/(?:récupère|récupèrent)[^.]*?(\d+d\d+)/)
  if (soin && !c.degats) c.soins = { de: soin[1], modificateur: MOD.test(t.slice(soin.index + soin[0].length)) }
  return c
}

const corrections = (() => {
  try { return JSON.parse(readFileSync(new URL('sorts-corrections.json', SORTIE), 'utf8')) } catch { return {} }
})()
for (const s of sorts) if (corrections[s.id]) Object.assign(s, corrections[s.id])
// Le texte des sorts part dans un fichier à part, chargé seulement quand on ouvre un sort (démarrage plus rapide).
const textesSorts = {}
for (const s of sorts) {
  const plus = s.niveauSuperieur?.match(/augmentent de (\d+d\d+) par niveau d’emplacement/)
  if (plus) s.calcul.parNiveau = plus[1]
  const materiel = s.composantes.match(/M \((.*)\)\s*$/)?.[1]
  s.composantes = s.composantes.replace(/\s*\(.*$/, '')
  textesSorts[s.id] = { texte: s.texte, ...(materiel ? { materiel } : {}), ...(s.niveauSuperieur ? { niveauSuperieur: s.niveauSuperieur } : {}), ...(s.ameliorationMineure ? { ameliorationMineure: s.ameliorationMineure } : {}) }
  delete s.texte; delete s.niveauSuperieur; delete s.ameliorationMineure
}
ecrire('sorts.json', sorts)
ecrire('textes/sorts.json', textesSorts)

// 3. Armes : « Nom Dégâts Propriétés Botte Poids Prix », ligne éventuellement coupée.
const BOTTES = 'Coup double|Écorchure|Enchaînement|Ouverture|Poussée|Ralentissement|Renversement|Sape'
const debutArmes = lignes.findIndex((l) => l.startsWith('Nom Dégâts Propriétés Botte d’arme Poids Prix'))
const finArmes = lignes.findIndex((l, i) => i > debutArmes && l.startsWith('Armures'))
const armes = []
let categorie = ''
let tampon = ''
for (const l of lignes.slice(debutArmes + 1, finArmes)) {
  if (/^Armes (courantes|de guerre)/.test(l)) { categorie = l.trim(); continue }
  tampon = tampon ? tampon + ' ' + l.trim() : l.trim()
  const m = tampon.match(new RegExp(`^(.+?) (\\d+d\\d+|1) (\\p{L}+) (.+) (${BOTTES}) (\\S+(?: kg| g)|—) (.+ (?:po|pa|pc))$`, 'u'))
  if (!m) continue
  tampon = ''
  const proprietes = m[4] === '—' ? [] : m[4].split(/, (?![^(]*\))/).map((p) => p.trim())
  const portee = m[4].match(/portée ([\d,]+)\/([\d,]+)/)
  armes.push({
    id: slug(m[1]),
    nom: m[1],
    categorie: categorie.includes('courantes') ? 'courante' : 'guerre',
    distance: categorie.includes('distance'),
    degats: { de: m[2], type: m[3] },
    proprietes,
    ...(portee ? { portee: [Number(portee[1].replace(',', '.')), Number(portee[2].replace(',', '.'))] } : {}),
    botte: m[5],
    poids: m[6],
    prix: m[7],
  })
}
ecrire('armes.json', armes)

// 4. Armures
const debutArmures = lignes.findIndex((l) => l.startsWith('Armures Classe d’armure (CA) Force Discrétion Poids Coût'))
const armures = []
let cat = ''
for (const l of lignes.slice(debutArmures + 1, debutArmures + 25)) {
  if (/^Armures (légères|intermédiaires|lourdes)/.test(l)) { cat = l.match(/légères|intermédiaires|lourdes/)[0]; continue }
  if (l.startsWith('Bouclier (')) { cat = 'bouclier'; continue }
  const m = l.trim().match(/^(.+?) (\+?\d+)(?: \+ modificateur de Dex( \(max 2\))?)? (—|For \d+) (—|Désavantage) (\S+ kg) (.+ po)$/)
  if (!m) { if (cat === 'bouclier') break; continue }
  const typeCa = cat === 'légères' ? 'dex' : cat === 'intermédiaires' ? 'dex-max-2' : cat === 'lourdes' ? 'fixe' : 'bonus'
  armures.push({
    id: slug(m[1]),
    nom: m[1],
    categorie: { légères: 'legere', intermédiaires: 'intermediaire', lourdes: 'lourde', bouclier: 'bouclier' }[cat],
    ca: Number(m[2].replace('+', '')),
    calculCa: typeCa,
    force: m[4] === '—' ? null : Number(m[4].slice(4)),
    discretionDesavantage: m[5] === 'Désavantage',
    poids: m[6],
    prix: m[7],
  })
}
ecrire('armures.json', armures)

// 5. États (glossaire) : « X [État] », puis « Tant que vous avez l’état X… », puis paragraphes « Titre. texte ».
const etats = []
for (let i = 0; i < lignes.length; i++) {
  const m = lignes[i].trim().match(/^(.+) \[État\]$/)
  if (!m) continue
  const corps = []
  let j = i + 1
  for (; j < lignes.length; j++) {
    const l = lignes[j]
    // Une entrée du glossaire commence par un titre court, sans espace ni ponctuation finale.
    const titre = !/\s$/.test(l) && !/[.,:;)»]$/.test(l) && l.length < 50
    if ((corps.length > 1 && titre) || /\[État\]\s*$/.test(l)) break
    corps.push(l)
  }
  etats.push({ id: slug(m[1]), nom: m[1], texte: recoller(corps) })
}
ecrire('etats.json', etats)

// 6. Classes, sous-classes, origines, dons, langues et équipement (modules de outils/srd/).
// Les textes longs partent dans referentiel/textes/*.json, chargés à la demande.
const { classe } = await import('./srd/classes.mjs')
const { historiques, especes, dons, langues } = await import('./srd/origines.mjs')
const { outils, materiel, catalogue, equipementDepart } = await import('./srd/equipement.mjs')
const { CLERC, GUERRIER } = await import('./srd/definitions.mjs')

const ou = outils()
const mat = materiel()
const catal = catalogue([armes, armures, ou.outils, mat.objets])
const depart = (eq) => Object.fromEntries(Object.entries(eq).map(([k, t]) => [k, equipementDepart(t, catal)]))

const textesClasses = {}
for (const def of [CLERC, GUERRIER]) {
  const c = classe(def)
  c.classe.equipement = depart(c.classe.equipement)
  ecrire(`classes/${def.id}.json`, c.classe)
  ecrire(`sous-classes/${def.sousClasse.id}.json`, c.sousClasse)
  Object.assign(textesClasses, c.textes)
}
ecrire('textes/classes.json', textesClasses)

const h = historiques()
for (const x of h.historiques) x.equipement = depart(x.equipement)
const e = especes()
const d = dons()
ecrire('historiques.json', h.historiques)
ecrire('especes.json', e.especes)
ecrire('dons.json', d.dons)
ecrire('langues.json', langues())
ecrire('textes/origines.json', { ...h.textes, ...e.textes, ...d.textes })
ecrire('equipement.json', [...ou.outils, ...mat.objets, ...mat.montures])
ecrire('textes/equipement.json', { ...ou.textes, ...mat.textes })

// 7. Objets magiques (lot 5) : catalogue chargé à la demande, texte à part.
const { objetsMagiques } = await import('./srd/objets-magiques.mjs')
const om = objetsMagiques()
ecrire('objets-magiques.json', om.objets)
ecrire('textes/objets-magiques.json', om.textes)

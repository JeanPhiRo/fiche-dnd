// Équipement du SRD 5.2.1 FR : outils, matériel d'aventurier (avec paquetages et variantes), montures.
// Les véhicules sont hors périmètre (décision lot 1). Armes et armures restent extraites par extraire-srd.mjs.
import { lignes, ligne, recoller, slug } from './commun.mjs'

const CARAC = { Force: 'for', Dextérité: 'dex', Constitution: 'con', Intelligence: 'int', Sagesse: 'sag', Charisme: 'cha' }
const PIECE = '(pp|po|pe|pa|pc)'

// « 2,5 kg » → 2.5 ; « 250 g » → 0.25 ; « — » → 0 ; « Variable » → null
export const enKg = (s) => {
  const t = s.trim()
  if (t === '—') return 0
  if (/^variable$/i.test(t)) return null
  const m = t.match(/^([\d ]+(?:,\d+)?) (kg|g)$/)
  if (!m) throw new Error(`Poids illisible : « ${s} »`)
  const n = Number(m[1].replace(/ /g, '').replace(',', '.'))
  return m[2] === 'g' ? n / 1000 : n
}
// « 1 000 po » → { valeur: 1000, piece: 'po' } ; « Variable » → null
export const enPrix = (s) => {
  const t = s.trim()
  if (/^variable$/i.test(t)) return null
  const m = t.match(new RegExp(`^([\\d ]+) ${PIECE}$`))
  if (!m) throw new Error(`Prix illisible : « ${s} »`)
  return { valeur: Number(m[1].replace(/ /g, '')), piece: m[2] }
}
const RE_POIDS = '(—|Variable|[\\d ]+(?:,\\d+)? k?g)'
const RE_PRIX = `(Variable|[\\d ]+ ${PIECE})`

// Lignes d'un tableau « Nom Poids Prix » ; une ligne coupée par le PDF est recollée à la suivante.
function tableau(debut, fin, re) {
  const res = []
  let tampon = ''
  for (const l of lignes.slice(debut, fin)) {
    if (l.trim() === 'Objet Poids Prix') continue
    tampon = tampon ? `${tampon} ${l.trim()}` : l.trim()
    const m = tampon.replace(/\s+/g, ' ').replace(' kg (pleine)', ' kg').match(re)
    if (m) {
      res.push(m)
      tampon = ''
    }
  }
  if (tampon) throw new Error(`Ligne de tableau incomplète : « ${tampon} »`)
  return res
}
const rePoidsPrix = new RegExp(`^(.+?) ${RE_POIDS} ${RE_PRIX}$`)

// ---------- Outils ----------
export function outils() {
  const d = ligne('Outils d’artisan')
  const f = ligne('Matériel d’aventurier', d)
  const autres = ligne('Autres outils', d)
  const liste = []
  const textes = {}
  for (let i = d; i < f; i++) {
    const m = lignes[i].trim().match(new RegExp(`^(.+) \\((variable|[\\d ]+ ${PIECE})\\)$`))
    if (!m || !lignes[i + 1].startsWith('Caractéristique :')) continue
    const c = lignes[i + 1].match(/^Caractéristique : (\S+) Poids : (.+)$/)
    let j = i + 2
    const bloc = []
    while (j < f && !(lignes[j + 1]?.startsWith('Caractéristique :')) && lignes[j].trim() !== 'Autres outils') bloc.push(lignes[j++])
    const texte = recoller(bloc)
    const champ = (nom) => texte.match(new RegExp(`${nom} : (.+?)(?= (Utilisation|Artisanat|Variantes) :|$)`))?.[1]
    const id = slug(m[1])
    const variantes = champ('Variantes')
      ?.split(/, (?![^(]*\))/)
      .map((v) => {
        const x = v.match(new RegExp(`^(.+?) \\(([\\d ]+ ${PIECE})(?:, (.+))?\\)$`))
        if (!x) throw new Error(`Variante illisible : « ${v} »`)
        const nom = x[1][0].toUpperCase() + x[1].slice(1)
        return { id: slug(nom), nom, prix: enPrix(x[2]), ...(x[4] ? { poidsKg: enKg(x[4]) } : {}) }
      })
    liste.push({
      id,
      nom: m[1],
      type: 'outil',
      categorie: i < autres ? 'artisan' : 'autre',
      caracteristique: CARAC[c[1]],
      poidsKg: /variable/.test(c[2]) ? null : enKg(c[2]),
      prix: m[2] === 'variable' ? null : enPrix(m[2]),
      ...(variantes ? { variantes } : {}),
    })
    textes[`objet:${id}`] = [`Utilisation : ${champ('Utilisation')}`, champ('Artisanat') && `Artisanat : ${champ('Artisanat')}`]
      .filter(Boolean)
      .join('\n')
  }
  return { outils: liste, textes }
}

// ---------- Matériel d'aventurier ----------
// Noms du tableau qui diffèrent du titre de leur description.
const NOMS = { 'Bouteille, verre': 'Bouteille en verre', Outre: 'Outre (pleine)' }

export function materiel() {
  const d = ligne('Matériel d’aventurier', ligne('Autres outils'))
  const dTab = ligne('Objet Poids Prix', d)
  const fTab = ligne('Trousse de soins 1,5 kg 5 po', dTab)
  const fin = ligne('Montures et véhicules', fTab)
  const objets = tableau(dTab + 1, fTab + 1, rePoidsPrix).map((m) => ({ id: slug(m[1]), nom: NOMS[m[1]] ?? m[1], type: 'materiel', poidsKg: enKg(m[2]), prix: enPrix(m[3]) }))
  // Le tableau est coupé en deux colonnes : « Objet Poids Prix » réapparaît au milieu.
  const parId = new Map(objets.map((o) => [o.id, o]))

  // Descriptions : « Nom (prix) » puis le texte ; les sous-tableaux deviennent des variantes.
  const zone = [...lignes.slice(d + 1, dTab), ...lignes.slice(fTab + 1, fin)]
  const reTitre = new RegExp(`^(.+?) \\((variable|[\\d ]+ ${PIECE}|sort mineur, .+?)\\)?$`)
  const textes = {}
  let courant = null
  let bloc = []
  const clore = () => {
    if (courant) textes[`objet:${courant}`] = recoller(bloc)
    bloc = []
  }
  const sousTableaux = { 'Focaliseurs arcaniques': [], 'Focaliseurs druidiques': [], 'Symboles sacrés': [], Munitions: [] }
  let sousTab = null
  for (let i = 0; i < zone.length; i++) {
    const l = zone[i].trim()
    const t = l.match(reTitre)
    const titre = t && (t[2].startsWith('sort mineur') ? 'Parchemin de sort' : t[1])
    if (titre && (parId.has(slug(titre)) || titre === 'Parchemin de sort')) {
      clore()
      sousTab = null
      courant = slug(titre)
      if (t[2].startsWith('sort mineur')) i++ // « du 1er niveau, 50 po) » sur la ligne suivante
      continue
    }
    if (l in sousTableaux) {
      sousTab = l
      i++ // ligne d'en-tête du sous-tableau
      continue
    }
    if (sousTab) sousTableaux[sousTab].push(zone[i])
    else bloc.push(zone[i])
  }
  clore()

  // Parchemins de sort : deux lignes du tableau, une seule description.
  for (const id of ['parchemin-de-sort-1er-niveau', 'parchemin-de-sort-sort-mineur']) textes[`objet:${id}`] = textes['objet:parchemin-de-sort']
  delete textes['objet:parchemin-de-sort']

  const variantes = (nom) =>
    sousLignes(sousTableaux[nom], rePoidsPrix).map((m) => ({ id: slug(m[1].replace(/ \(.*\)$/, '')), nom: m[1], poidsKg: enKg(m[2]), prix: enPrix(m[3]) }))
  parId.get('focaliseur-arcanique').variantes = variantes('Focaliseurs arcaniques')
  parId.get('focaliseur-druidique').variantes = variantes('Focaliseurs druidiques')
  parId.get('symbole-sacre').variantes = variantes('Symboles sacrés')
  const reMun = new RegExp(`^(.+?) (\\d+) (\\S+) ${RE_POIDS} ${RE_PRIX}$`)
  parId.get('munitions').variantes = sousLignes(sousTableaux.Munitions, reMun).map((m) => ({
    id: slug(m[1]),
    nom: m[1],
    quantite: Number(m[2]),
    rangement: slug(m[3] === 'Étui' ? 'Étui pour carreaux d’arbalète' : m[3]),
    poidsKg: enKg(m[4]),
    prix: enPrix(m[5]),
  }))

  // Paquetages : leur contenu, résolu en objets du référentiel.
  for (const o of objets.filter((x) => x.id.startsWith('paquetage-'))) {
    const t = textes[`objet:${o.id}`]
    const contenu = t.match(/objets suivants : (.+)\.$/)?.[1]
    if (!contenu) throw new Error(`Contenu introuvable : ${o.id}`)
    o.contenu = contenu.split(', ').map((x) => {
      const r = resoudre(x, parId)
      if (!r.ref) throw new Error(`Objet inconnu dans ${o.id} : « ${x} »`)
      return r
    })
  }

  // Montures et animaux (véhicules exclus), selles et fourrage.
  const dMont = ligne('Montures et autres animaux', fin)
  const montures = sousLignes(lignes.slice(dMont + 2, ligne('Harnachement et véhicules tractés', dMont)), new RegExp(`^(.+?) ([\\d ]+(?:,\\d+)? kg) ${RE_PRIX}$`)).map(
    (m) => ({ id: slug(m[1]), nom: m[1], type: 'monture', chargeKg: enKg(m[2]), prix: enPrix(m[3]) }),
  )
  const dHarn = ligne('Harnachement et véhicules tractés', dMont)
  const harn = lignes.slice(dHarn + 2, ligne('Véhicules de grande taille', dHarn))
  const sellerie = []
  for (const l of harn) {
    const m = l.trim().match(rePoidsPrix)
    if (!m) continue
    if (/^(d’équitation|exotique|militaire)$/.test(m[1])) sellerie.push({ id: slug(`selle ${m[1]}`), nom: `Selle ${m[1]}`, type: 'materiel', poidsKg: enKg(m[2]), prix: enPrix(m[3]) })
    else if (m[1].startsWith('Fourrage')) sellerie.push({ id: 'fourrage', nom: 'Fourrage (par jour)', type: 'materiel', poidsKg: enKg(m[2]), prix: enPrix(m[3]) })
  }
  textes['objet:selle-militaire'] = 'Une selle militaire octroie l’Avantage aux tests de caractéristique que vous effectuez pour rester en selle.'
  textes['objet:selle-exotique'] = 'Une selle exotique est nécessaire pour chevaucher une monture aquatique ou volante.'
  return { objets: [...objets, ...sellerie], montures, textes }
}

function sousLignes(ls, re) {
  const res = []
  let tampon = ''
  for (const l of ls) {
    tampon = tampon ? `${tampon} ${l.trim()}` : l.trim()
    const m = tampon.replace(/\s+/g, ' ').match(re)
    if (m) {
      res.push(m)
      tampon = ''
    }
  }
  if (tampon) throw new Error(`Ligne de sous-tableau incomplète : « ${tampon} »`)
  return res
}

// ---------- Résolution d'un libellé (« 10 bougies », « 5 jours de rations ») ----------
const ALIAS = {
  porteplume: 'porte-plume',
  chaussetrappes: 'chausse-trappes',
  'etuis-a-cartes-et-a-parchemins': 'etui-a-cartes-ou-a-parchemins',
  'etui-a-cartes-et-a-parchemins': 'etui-a-cartes-ou-a-parchemins',
  'flasques-d-huile': 'huile',
  'flasque-d-huile': 'huile',
  'jours-de-rations': 'rations',
  'jour-de-rations': 'rations',
  'feuilles-de-papier': 'papier',
  'feuilles-de-parchemin': 'parchemin',
  'feuilles-de-parchemins': 'parchemin',
  dagues: 'dague',
  javelines: 'javeline',
  fleches: 'fleches',
}
const singulier = (id) => id.split('-').map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m)).join('-')

// Renvoie { ref, quantite } si l'objet est connu, sinon { nom, quantite } (objet libre).
export function resoudre(libelle, connus) {
  let t = libelle.trim().replace(/^(et|ou) /, '')
  let quantite = 1
  const q = t.match(/^(\d+) (.+)$/)
  if (q) [quantite, t] = [Number(q[1]), q[2]]
  // « parchemin (10 feuilles) », « livre (de prières) »
  const p = t.match(/^(.+?) \((\d+) feuilles?\)$/)
  if (p) [t, quantite] = [p[1], Number(p[2])]
  const base = slug(t.replace(/ \(.*\)$/, ''))
  for (const id of [base, ALIAS[base], singulier(base), ALIAS[singulier(base)]]) {
    if (id && connus.has(id)) return { ref: id, quantite, ...(t.includes('(') ? { precision: t.match(/\((.*)\)/)[1] } : {}) }
  }
  return { nom: t[0].toUpperCase() + t.slice(1), quantite }
}

// ---------- Équipement de départ (classes, historiques) ----------
// `catalogue` : tous les objets du référentiel (armes, armures, outils, matériel) ; les munitions et
// les formes de focaliseur ou de symbole sacré sont reconnues comme variantes.
export function catalogue(listes) {
  const connus = new Map()
  const variantes = new Map()
  for (const o of listes.flat()) {
    connus.set(o.id, o)
    for (const v of o.variantes ?? []) variantes.set(v.id, { ref: o.id, variante: v.id })
  }
  return { connus, variantes }
}

export function equipementDepart(texte, { connus, variantes }) {
  const morceaux = texte.split(/, /).flatMap((m) => m.split(/ et (?=\d+ p[oa]$)/)).flatMap((m) => m.split(' + '))
  return morceaux.map((m) => {
    const t = m.trim()
    const po = t.match(/^(\d+) (po|pa)$/)
    if (po) return { pieces: Number(po[1]), piece: po[2] }
    const q = t.match(/^(\d+) (.+)$/)
    const nom = q ? q[2] : t
    const quantite = q ? Number(q[1]) : 1
    const base = slug(nom.replace(/ \(.*\)$/, ''))
    for (const id of [base, singulier(base), ALIAS[base]]) {
      if (id && variantes.has(id)) return { ...variantes.get(id), quantite }
    }
    return resoudre(t, connus)
  })
}

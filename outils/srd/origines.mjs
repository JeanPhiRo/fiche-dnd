// Historiques, espèces, dons et langues dans le format commun.
// Le texte vient du SRD ; les effets calculés (6 types de l'AF + « special » pour le moteur) sont saisis ici,
// parce que le livre les décrit en phrases. Les tests vérifient que chaque référence existe.
import { entre, ligne, lignes, recoller, slug, parTitres } from './commun.mjs'
import { competenceId } from './classes.mjs'

const CARAC = { Force: 'for', Dextérité: 'dex', Constitution: 'con', Intelligence: 'int', Sagesse: 'sag', Charisme: 'cha' }
const maitrise = { type: 'utilisations', nombre: 'maitrise', recharge: 'repos-long' }
const sorts = (niveau, ...ids) => ids.map((sort) => ({ type: 'sort', sort, ...(niveau > 1 ? { niveau } : {}), toujoursPrepare: true, ...(niveau > 1 ? { gratuit: 'repos-long' } : {}) }))

// ——— Historiques ———
export function historiques() {
  const bloc = entre('Description des historiques', 'Espèces des personnages')
  const noms = ['Acolyte', 'Criminel', 'Sage', 'Soldat']
  const res = []
  const textes = {}
  noms.forEach((nom, i) => {
    const d = bloc.findIndex((l) => l.trim() === nom)
    const f = i + 1 < noms.length ? bloc.findIndex((l) => l.trim() === noms[i + 1]) : bloc.length
    const t = recoller(bloc.slice(d + 1, f))
    const champ = (a, b) => { const x = t.indexOf(a) + a.length; return t.slice(x, b ? t.indexOf(b, x) : undefined).trim() }
    const don = champ('Don :', 'Maîtrises de compétence').replace(/ \(cf\. « Dons »\)/, '')
    const donM = don.match(/^(.+?)(?: \((\w+)\))?$/)
    const equip = champ('Équipement :').replace(/^Choisissez A ou B : /, '')
    const outil = champ('Maîtrise d’outils :', 'Équipement :').replace(/ \(cf\. « Équipement »\)/, '')
    res.push({
      id: slug(nom),
      nom,
      caracteristiques: champ('Valeurs de caractéristique :', 'Don :').split(', ').map((c) => CARAC[c.trim()]),
      don: { id: slug(donM[1]), ...(donM[2] ? { liste: slug(donM[2]) } : {}) },
      competences: champ('Maîtrises de compétence :', 'Maîtrise d’outils').split(' et ').map(competenceId),
      outil: /^Choisissez/.test(outil) ? { choix: slug(outil.replace(/^Choisissez un type de /, '')) } : { ref: slug(outil) },
      equipement: { A: equip.match(/\(A\) (.+?) ; ou/)[1], B: equip.match(/\(B\) (.+)$/)[1] },
    })
    textes[`historique:${slug(nom)}`] = t
  })
  return { historiques: res, textes }
}

// ——— Espèces ———
const ESPECES = [
  { nom: 'Drakéide', vision: 18, traits: {
    'Ascendance draconique': { options: [
      ['Airain', 'feu'], ['Argent', 'froid'], ['Blanc', 'froid'], ['Bleu', 'foudre'], ['Bronze', 'foudre'],
      ['Cuivre', 'acide'], ['Noir', 'acide'], ['Or', 'feu'], ['Rouge', 'feu'], ['Vert', 'poison'],
    ].map(([nom, degats]) => ({ id: slug(nom), nom: `Dragon ${nom.toLowerCase()}`, degats })) },
    'Résistance aux dégâts': { effets: [{ type: 'resistance', degats: 'ascendance' }] },
    Souffle: { effets: [maitrise] },
    'Vision dans le noir': {},
    'Vol draconique': { niveau: 5, effets: [{ type: 'utilisations', nombre: 1, recharge: 'repos-long' }] },
  } },
  { nom: 'Elfe', vision: 18, traits: {
    'Ascendance féerique': {},
    'Lignage elfique': { options: [
      { id: 'drow', nom: 'Drow', effets: [{ type: 'bonus', cible: 'vision-dans-le-noir', valeur: 36 }, ...sorts(1, 'lumieres-dansantes'), ...sorts(3, 'lueurs-feeriques'), ...sorts(5, 'tenebres')] },
      { id: 'elfe-sylvestre', nom: 'Elfe sylvestre', effets: [{ type: 'bonus', cible: 'vitesse', valeur: 10.5 }, ...sorts(1, 'druidisme'), ...sorts(3, 'grande-foulee'), ...sorts(5, 'passage-sans-trace')] },
      { id: 'haut-elfe', nom: 'Haut-elfe', effets: [...sorts(1, 'prestidigitation'), ...sorts(3, 'detection-de-la-magie'), ...sorts(5, 'foulee-brumeuse')] },
    ], caracteristiqueIncantation: ['int', 'sag', 'cha'] },
    'Sens aiguisés': { effets: [{ type: 'maitrise', domaine: 'competence', choix: 1, parmi: ['intuition', 'perception', 'survie'] }] },
    Transe: {},
    'Vision dans le noir': {},
  } },
  { nom: 'Gnome', taille: ['P'], vision: 18, traits: {
    'Lignage gnome': { options: [
      { id: 'gnome-des-forets', nom: 'Gnome des forêts', effets: [...sorts(1, 'illusion-mineure', 'communication-avec-les-animaux'), maitrise] },
      { id: 'gnome-des-roches', nom: 'Gnome des roches', effets: sorts(1, 'prestidigitation', 'reparation') },
    ], caracteristiqueIncantation: ['int', 'sag', 'cha'] },
    'Ruse gnome': {},
    'Vision dans le noir': {},
  } },
  { nom: 'Goliath', vitesse: 10.5, vision: 0, traits: {
    'Ascendance gigante': { effets: [maitrise], options: [
      'Brûlure ignée', 'Endurance de la pierre', 'Froid mordant', 'Renversement des coteaux', 'Saut des nuées', 'Tonnerre des cieux',
    ].map((nom) => ({ id: slug(nom), nom })) },
    'Forme de géant': { niveau: 5, effets: [{ type: 'utilisations', nombre: 1, recharge: 'repos-long' }] },
    'Forte carrure': {},
  } },
  { nom: 'Halfelin', taille: ['P'], vision: 0, traits: { 'Agilité halfeline': {}, Brave: {}, Chance: {}, 'Discrétion naturelle': {} } },
  { nom: 'Humain', taille: ['M', 'P'], vision: 0, traits: {
    Compétent: { effets: [{ type: 'maitrise', domaine: 'competence', choix: 1 }] },
    Ingénieux: { effets: [{ type: 'special', code: 'inspiration-repos-long' }] },
    Polyvalent: { effets: [{ type: 'special', code: 'don-origine' }] },
  } },
  { nom: 'Nain', vision: 36, traits: {
    'Connaissance de la pierre': { effets: [maitrise] },
    'Résistance naine': { effets: [{ type: 'resistance', degats: 'poison' }] },
    'Ténacité naine': { effets: [{ type: 'bonus', cible: 'pv-max-par-niveau', valeur: 1 }] },
    'Vision dans le noir': {},
  } },
  { nom: 'Orc', vision: 36, traits: {
    Acharnement: { effets: [{ type: 'utilisations', nombre: 1, recharge: 'repos-long' }] },
    'Poussée d’adrénaline': { effets: [{ type: 'utilisations', nombre: 'maitrise', recharge: 'repos-court' }] },
    'Vision dans le noir': {},
  } },
  { nom: 'Tieffelin', taille: ['M', 'P'], vision: 18, traits: {
    'Héritage fiélon': { options: [
      { id: 'abyssal', nom: 'Abyssal', effets: [{ type: 'resistance', degats: 'poison' }, ...sorts(1, 'bouffee-de-poison'), ...sorts(3, 'rayon-empoisonne'), ...sorts(5, 'immobilisation-de-personne')] },
      { id: 'chtonien', nom: 'Chtonien', effets: [{ type: 'resistance', degats: 'nécrotiques' }, ...sorts(1, 'contact-glacial'), ...sorts(3, 'simulacre-de-vie'), ...sorts(5, 'rayon-affaiblissant')] },
      { id: 'infernal', nom: 'Infernal', effets: [{ type: 'resistance', degats: 'feu' }, ...sorts(1, 'trait-de-feu'), ...sorts(3, 'represailles-infernales'), ...sorts(5, 'tenebres')] },
    ], caracteristiqueIncantation: ['int', 'sag', 'cha'] },
    'Présence d’outre-monde': { effets: sorts(1, 'thaumaturgie') },
    'Vision dans le noir': {},
  } },
]

// Tables glissées au milieu des traits dans le texte du PDF : on les retire avant de découper.
const TABLES = [['Ancêtres draconiques', 'Résistance aux dégâts.'], ['Lignages elfiques', 'Forme de géant.'], ['Héritages fiélons', 'Dons']]

export function especes() {
  const debut = ligne('Description des espèces')
  const fin = ligne('Dons', debut)
  let bloc = lignes.slice(debut + 1, fin)
  for (const [a, b] of TABLES) {
    const i = bloc.findIndex((l) => l.trim() === a)
    const j = bloc.findIndex((l, k) => k > i && l.startsWith(b))
    if (i >= 0) bloc = [...bloc.slice(0, i), ...bloc.slice(j < 0 ? bloc.length : j)]
  }
  const noms = ESPECES.map((e) => e.nom)
  const res = []
  const textes = {}
  for (const e of ESPECES) {
    const d = bloc.findIndex((l) => l.trim() === e.nom)
    const suivant = noms[noms.indexOf(e.nom) + 1]
    const f = suivant ? bloc.findIndex((l) => l.trim() === suivant) : bloc.length
    const corps = bloc.slice(d + 1, f)
    const t = recoller(corps)
    const vitesse = Number(t.match(/Vitesse : ([\d,]+) m/)[1].replace(',', '.'))
    const titres = Object.keys(e.traits)
    const debutTraits = corps.findIndex((l) => l.startsWith(`${titres[0]}.`))
    const parTrait = parTitres(corps.slice(debutTraits), titres)
    const id = slug(e.nom)
    res.push({
      id,
      nom: e.nom,
      type: 'Humanoïde',
      tailles: e.taille ?? ['M'],
      vitesse,
      visionDansLeNoir: e.vision,
      traits: titres.map((nom) => ({ id: slug(nom), nom, ...e.traits[nom] })),
    })
    textes[`espece:${id}`] = recoller(corps.slice(0, debutTraits))
    for (const nom of titres) textes[`${id}:${slug(nom)}`] = parTrait[nom]
  }
  return { especes: res, textes }
}

// ——— Dons ———
const CATEGORIES = { 'Don d’origines': 'origine', 'Don général': 'general', 'Don de Style de combat': 'style', 'Don de faveur épique': 'epique' }
const EFFETS_DONS = {
  doue: [{ type: 'maitrise', domaine: 'competence-ou-outil', choix: 3 }],
  'initie-a-la-magie': [{ type: 'special', code: 'initie-a-la-magie' }],
  vigilant: [{ type: 'special', code: 'initiative-maitrise' }],
  'amelioration-de-caracteristique': [{ type: 'caracteristique', choix: ['for', 'dex', 'con', 'int', 'sag', 'cha'], valeur: 2, repartir: true, max: 20 }],
  empoigneur: [{ type: 'caracteristique', choix: ['for', 'dex'], valeur: 1, max: 20 }],
  archerie: [{ type: 'bonus', cible: 'attaque-distance', valeur: 2 }],
  defense: [{ type: 'bonus', cible: 'ca-en-armure', valeur: 1 }],
  'faveur-d-attaque-irresistible': [{ type: 'caracteristique', choix: ['for', 'dex'], valeur: 1, max: 30 }],
  'faveur-de-memoire-magique': [{ type: 'caracteristique', choix: ['int', 'sag', 'cha'], valeur: 1, max: 30 }],
}
const EPIQUE_LIBRE = [{ type: 'caracteristique', choix: ['for', 'dex', 'con', 'int', 'sag', 'cha'], valeur: 1, max: 30 }]

export function dons() {
  const d = ligne('Dons d’origines', ligne('Description des dons'))
  const f = ligne('Vente d’équipement', d)
  const bloc = lignes.slice(d, f)
  const entetes = new Set(['Dons d’origines', 'Dons généraux', 'Dons de Style de combat', 'Dons de faveur épique'])
  const debuts = []
  bloc.forEach((l, i) => { if (/^Don (d’origines|général|de Style de combat|de faveur épique)/.test(bloc[i + 1] ?? '') && !entetes.has(l.trim())) debuts.push(i) })
  const res = []
  const textes = {}
  debuts.forEach((i, k) => {
    const nom = bloc[i].trim()
    const fin = k + 1 < debuts.length ? debuts[k + 1] : bloc.length
    const corps = bloc.slice(i + 1, fin).filter((l) => !entetes.has(l.trim()))
    const t = recoller(corps)
    const cat = Object.keys(CATEGORIES).find((c) => t.startsWith(c))
    const prq = t.match(/^[^(]+?\(prérequis : ([^)]+)\)/)
    const ent = prq ? prq[0] : cat
    const id = slug(nom)
    const repetable = /Répétable\./.test(t)
    res.push({
      id,
      nom,
      categorie: CATEGORIES[cat],
      prerequis: prq ? prq[1].split(/, (?![^(]*\))/).map((x) => x.trim()) : [],
      repetable,
      effets: EFFETS_DONS[id] ?? (CATEGORIES[cat] === 'epique' ? EPIQUE_LIBRE : []),
    })
    textes[`don:${id}`] = t.slice(ent.length).trim()
  })
  return { dons: res, textes }
}

// ——— Langues ———
export function langues() {
  const d = ligne('Langues courantes')
  const courantes = []
  for (let i = d + 2; !lignes[i].startsWith('La table'); i++) courantes.push(lignes[i].trim().replace(/^(—|\d+(–\d+)?) /, ''))
  const r = ligne('Langues rares', d)
  const rares = []
  for (let i = r + 2; !lignes[i].startsWith('*'); i++)
    for (const n of lignes[i].trim().split(/ (?=[A-ZÉ])/)) rares.push(n.replace('*', '').trim())
  return [
    ...courantes.map((nom) => ({ id: slug(nom), nom, rarete: 'courante' })),
    ...rares.map((nom) => ({ id: slug(nom), nom, rarete: 'rare' })),
  ]
}

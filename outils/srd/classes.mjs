// Classes et sous-classes dans le format commun : traits de base, table des niveaux 1 à 20, aptitudes.
// Les textes des aptitudes partent dans referentiel/textes/aptitudes.json (chargé à la demande).
import { lignes, ligne, recoller, slug } from './commun.mjs'

const CARAC = { Force: 'for', Dextérité: 'dex', Constitution: 'con', Intelligence: 'int', Sagesse: 'sag', Charisme: 'cha' }
const COMP = {
  Acrobaties: 'acrobaties', Arcanes: 'arcanes', Athlétisme: 'athletisme', Discrétion: 'discretion', Dressage: 'dressage',
  Escamotage: 'escamotage', Histoire: 'histoire', Intimidation: 'intimidation', Intuition: 'intuition', Investigation: 'investigation',
  Médecine: 'medecine', Nature: 'nature', Perception: 'perception', Persuasion: 'persuasion', Religion: 'religion',
  Représentation: 'representation', Survie: 'survie', Tromperie: 'tromperie',
}
export const competenceId = (nom) => {
  const id = COMP[nom.trim()]
  if (!id) throw new Error(`Compétence inconnue : ${nom}`)
  return id
}
const liste = (t) => t.split(/, | et /).map((x) => x.trim()).filter(Boolean)

// Lit la table « Aptitudes du X » : niveau, bonus, aptitudes, puis `colonnes` valeurs (et 9 emplacements si lanceur).
function table(nomClasse, colonnes, lanceur, du = 'du ') {
  const d = ligne(`Aptitudes ${du}${nomClasse}`, ligne(`Aptitudes de classe ${du}${nomClasse}`))
  const nbFin = colonnes.length + (lanceur ? (typeof lanceur === 'number' ? lanceur : 9) : 0)
  const rangs = []
  const utilisees = new Set([d])
  let tampon = ''
  for (let i = d + 1; rangs.length < 20; i++) {
    const l = lignes[i].trim()
    if (!rangs.length && !tampon && !/^\d+ \+\d/.test(l)) { utilisees.add(i); continue } // en-têtes de colonnes
    if (!tampon && !/^\d+ \+\d/.test(l)) continue
    utilisees.add(i)
    // Les pages de texte peuvent s'intercaler au milieu de la table : on n'en garde que les lignes de la table.
    if (tampon && /^Niveau \d+ :/.test(l)) throw new Error(`Table ${nomClasse} coupée au niveau ${rangs.length + 1}`)
    // Lot 7 : « +4,50 m » (moine) devient un seul jeton « +4,50 ».
    tampon = (tampon ? `${tampon} ${l}` : l).replace(/(\+\d+(?:,\d+)?) m(?= |$)/g, '$1')
    const mots = tampon.split(' ')
    const fin = mots.slice(-nbFin)
    if (mots.length < nbFin + 3 || !fin.every((x) => /^(\d+|—|\+\d+(,\d+)?|\d*d\d+)$/.test(x))) continue
    const m = tampon.match(/^(\d+) \+(\d) (.*)$/)
    const corps = m[3].split(' ').slice(0, -nbFin).join(' ')
    // Valeurs : « — » = 0 ; « 3d6 » = 3 dés (ou 6 faces si la colonne a `de: 'faces'`) ; « +2 » = 2 ; « +4,50 » = 4,5.
    const n = (x, c) => {
      if (x === '—') return 0
      const d = x.match(/^(\d*)d(\d+)$/)
      if (d) return Number(c?.de === 'faces' || !d[1] ? d[2] : d[1])
      return Number(x.replace('+', '').replace(',', '.'))
    }
    const vals = fin.map((x, k) => n(x, colonnes[k]))
    rangs.push({
      niveau: Number(m[1]),
      maitrise: Number(m[2]),
      aptitudes: corps === '—' ? [] : corps.split(', ').map((x) => x.trim()),
      colonnes: Object.fromEntries(colonnes.map((c, k) => [c.id, vals[k]])),
      emplacements: lanceur ? vals.slice(colonnes.length).filter((x) => x > 0) : [],
    })
    tampon = ''
  }
  rangs.utilisees = utilisees
  return rangs
}

// Sections « Niveau N : Titre » entre deux repères.
// `exclues` : lignes de la table de classe intercalées dans le texte ; « Liste des sorts de X » clôt la dernière section.
function sections(debut, fin, exclues = new Set()) {
  const res = []
  let cur = null
  for (let i = debut; i < fin; i++) {
    const l = lignes[i]
    if (exclues.has(i)) continue
    // Lot 8b : les options (Métamagie, Manifestations occultes) closent aussi la dernière section.
    if (/^Liste des sorts d/.test(l.trim()) || /^Options de (Métamagie|Manifestation occulte)$/.test(l.trim())) cur = null
    const m = l.trim().match(/^Niveau (\d+) : (.+)$/)
    // « Niveau 9 : Communication avec » + « le protecteur » : titre coupé sur deux lignes.
    if (m && / avec$/.test(m[2].trim())) { m[2] = `${m[2].trim()} ${lignes[i + 1].trim()}`; i++ }
    if (m) { cur = { niveau: Number(m[1]), nom: m[2].trim(), lignes: [] }; res.push(cur) } else if (cur) cur.lignes.push(l)
  }
  return res.map((s) => ({ id: slug(s.nom), niveau: s.niveau, nom: s.nom, texte: recoller(s.lignes) }))
}

// Traits de base : on lit l'encadré jusqu'à « Devenir X… ».
function traitsDeBase(nomClasse, du = 'du ') {
  const d = ligne(`Traits de base ${du}${nomClasse}`)
  const t = recoller(lignes.slice(d + 1, ligne(`Devenir ${nomClasse}…`, d)))
  const champ = (debut, fin) => t.slice(t.indexOf(debut) + debut.length, fin ? t.indexOf(fin) : undefined).trim()
  const comp = champ('Maîtrises de compétence', 'Maîtrises d’arme').match(/^(\d) au choix parmi : (.+)$/)
  const equip = champ('Équipement de départ')
  const options = [...equip.matchAll(/\(([A-C])\) ([^;]+?)(?: ;| ; ou|$)/g)].map((m) => [m[1], m[2].replace(/^ou /, '').replace(/ ; ou$/, '').trim()])
  return {
    caracteristiquePrincipale: liste(champ('Caractéristique principale', 'Dé de vie').replace(' ou ', ', ')).map((c) => CARAC[c]),
    // « Force ou Dextérité » : l'une ou l'autre, selon le style de jeu (sinon : toutes comptent).
    ...(champ('Caractéristique principale', 'Dé de vie').includes(' ou ') ? { principaleAuChoix: true } : {}),
    deDeVie: Number(champ('Dé de vie d', ' par niveau')),
    sauvegardes: liste(champ('Maîtrise des jets de sauvegarde', 'Maîtrises de compétence')).map((c) => CARAC[c]),
    // Barde : « 3 compétences au choix » = parmi toutes.
    competences: comp ? { nombre: Number(comp[1]), parmi: comp[2].split(/, | et /).map(competenceId) }
      : { nombre: Number(champ('Maîtrises de compétence', 'Maîtrises d’arme').match(/^(\d) compétences au choix/)[1]), parmi: Object.values(COMP) },
    maitrises: {
      armes: /de guerre/.test(champ('Maîtrises d’arme', 'Formation aux armures')) ? ['courantes', 'guerre'] : ['courantes'],
      armures: ['legere', 'intermediaire', 'lourde', 'bouclier'].filter((a) =>
        ({ legere: /légères/, intermediaire: /intermédiaires/, lourde: /lourdes/, bouclier: /boucliers/ })[a].test(champ('Formation aux armures', 'Équipement de départ'))),
      outils: [],
    },
    equipement: Object.fromEntries(options.map(([k, v]) => [k, v.replace(/\s+/g, ' ')])),
  }
}

// `def` : ce que le texte ne dit pas de façon lisible (colonnes, incantation, choix, effets).
export function classe(def) {
  // Lot 8b : « de l’Ensorceleur », « de l’Occultiste ».
  const du = def.du ?? 'du '
  const base = traitsDeBase(def.nom, du)
  const progression = table(def.nom, def.colonnes, def.incantation ? (def.emplacementsMax ?? 9) : 0, du)
  const dSec = ligne(`Aptitudes de classe ${du}${def.nom}`)
  const dSous = ligne(def.sousClasse.repere ?? `Sous-classe de ${def.nom} : ${def.sousClasse.nom}`, dSec, true)
  const apt = sections(dSec, dSous, progression.utilisees)
  // Même nom à deux niveaux (ex. Coup brutal amélioré, 13 et 17) : le second devient « …-17 ».
  const vus = new Set()
  for (const a of apt) { if (vus.has(a.id)) a.id = `${a.id}-${a.niveau}`; vus.add(a.id) }
  const fSous = ligne(def.sousClasse.fin, dSous + 1)
  const aptSous = sections(dSous, fSous)
  const textes = {}
  for (const a of apt) textes[`${def.id}:${a.id}`] = a.texte
  for (const a of aptSous) textes[`${def.sousClasse.id}:${a.id}`] = a.texte
  const idTable = (nom) => slug(nom.replace(/ \((une|deux|trois) utilisations?\)$/, ''))
  const json = {
    id: def.id,
    nom: def.nom,
    ...base,
    ...(def.incantation ? { incantation: def.incantation } : {}),
    colonnes: def.colonnes.map(({ de, ...c }) => c),
    sousClasseNiveau: 3,
    sousClasses: [def.sousClasse.id],
    progression: progression.map((r) => ({ ...r, aptitudes: r.aptitudes.map((n) => {
      const id = def.alias?.[idTable(n)] ?? idTable(n)
      return { id: apt.some((a) => a.id === `${id}-${r.niveau}`) ? `${id}-${r.niveau}` : id, libelle: n }
    }) })),
    aptitudes: apt.map(({ texte, ...a }) => ({ ...a, ...(def.aptitudes?.[a.id] ?? {}) })),
  }
  const sous = {
    id: def.sousClasse.id,
    classe: def.id,
    nom: def.sousClasse.nom,
    ...(def.sousClasse.sortsToujoursPrepares ? { sortsToujoursPrepares: def.sousClasse.sortsToujoursPrepares } : {}),
    aptitudes: aptSous.map(({ texte, ...a }) => ({ ...a, ...(def.sousClasse.aptitudes?.[a.id] ?? {}) })),
  }
  return { classe: json, sousClasse: sous, textes }
}

// Lot 8b : extrait magicien, ensorceleur et occultiste du SRD, avec les options de Métamagie et de
// Manifestation occulte (nom, prérequis, coût, texte). Les textes déjà présents dans
// referentiel/textes/classes.json (retouchés à la main) ne sont jamais écrasés.
// Usage : node outils/classes-lot8b.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { classe } from './srd/classes.mjs'
import { ENSORCELEUR, MAGICIEN, OCCULTISTE } from './srd/definitions.mjs'
import { ecrire, ligne, lignes, recoller, slug } from './srd/commun.mjs'

const lire = (f) => JSON.parse(readFileSync(new URL(`../referentiel/${f}`, import.meta.url), 'utf8'))
const { equipementDepart, catalogue } = await import('./srd/equipement.mjs')
const catal = catalogue([lire('armes.json'), lire('armures.json'), lire('equipement.json')])

// Options entre deux repères : un titre (ligne courte, sans point final) suivi de « Prérequis : », « Coût : »
// ou du texte. Les titres sont donnés : l'extraction ne devine pas.
const METAMAGIES = ['Sort accéléré', 'Sort ample', 'Sort chercheur', 'Sort étendu', 'Sort intensifié', 'Sort jumeau', 'Sort prévenant', 'Sort renforcé', 'Sort subtil', 'Sort transmuté']
const MANIFESTATIONS = ['Armure d’ombres', 'Buveuse de vie', 'Décharge déchirante', 'Décharge répulsive', 'Engagement du maître des chaînes', 'Enseignement des Premiers-Nés',
  'Esprit occulte', 'Frappe occulte', 'Lame assoiffée', 'Lame dévorante', 'Lance occulte', 'Maître des formes', 'Maître des ombres', 'Mille visages', 'Murmures de la tombe',
  'Pacte de la chaîne', 'Pacte de la lame', 'Pacte du grimoire', 'Pas aérien', 'Perception transférée', 'Présent des profondeurs', 'Présent des sauveurs', 'Royaumes lointains',
  'Saut d’outre-monde', 'Vigueur fiélonne', 'Vision du diable', 'Vision sorcière', 'Visions embrumées']

function options(debut, fin, noms, prefixe) {
  const d = ligne(debut), f = ligne(fin, d)
  const res = []
  let cur = null
  for (let i = d + 1; i < f; i++) {
    const l = lignes[i].trim()
    // « Prérequis : …, manifestation » + « Lame assoiffée » : un nom coupé n'est pas un titre.
    if (noms.includes(l) && !/manifestation\s*$/.test(lignes[i - 1])) { cur = { nom: l, lignes: [] }; res.push(cur); continue }
    if (cur) cur.lignes.push(lignes[i])
  }
  if (res.length !== noms.length) throw new Error(`${debut} : ${res.length} options lues sur ${noms.length}`)
  return res.map(({ nom, lignes: ls }) => {
    let t = recoller(ls)
    const o = { id: slug(nom), nom }
    // « Prérequis : Niveau d’Occultiste 5+, manifestation Pacte de la lame » puis le texte de l'option.
    const pre = t.match(/^Prérequis : (Niveau d’Occultiste (\d+)\+)?,? ?/)
    if (pre) {
      t = t.slice(pre[0].length)
      const o2 = noms.find((x) => t.startsWith(`manifestation ${x}`))
      const txt = !o2 && t.match(/^(un sort mineur d’Occultiste [^A-ZÀ-Ý]+?) (?=[A-ZÀ-Ý])/u)
      o.prerequis = { ...(pre[2] ? { niveau: Number(pre[2]) } : {}), ...(o2 ? { option: slug(o2) } : {}), ...(txt ? { texte: txt[1] } : {}) }
      t = t.slice(o2 ? `manifestation ${o2}`.length : txt ? txt[0].length : 0).trim()
    }
    const cout = t.match(/^Coût : (\d+) points? de Sorcellerie\s*/)
    if (cout) { o.cout = Number(cout[1]); t = t.slice(cout[0].length).trim() }
    if (/Répétable\./.test(t)) o.repetable = true
    return { option: o, cle: `${prefixe}:${o.id}`, texte: t }
  })
}

const textesFichier = new URL('../referentiel/textes/classes.json', import.meta.url)
const textes = JSON.parse(readFileSync(textesFichier, 'utf8'))
const ajouterTexte = (k, v) => { if (!(k in textes)) textes[k] = v }

const meta = options('Options de Métamagie', 'Liste des sorts d’Ensorceleur', METAMAGIES, 'ensorceleur')
const manif = options('Options de Manifestation occulte', 'Liste des sorts d’Occultiste', MANIFESTATIONS, 'occultiste')

for (const def of [MAGICIEN, ENSORCELEUR, OCCULTISTE]) {
  const c = classe(def)
  c.classe.equipement = Object.fromEntries(Object.entries(c.classe.equipement).map(([k, t]) => [k, equipementDepart(t, catal)]))
  const opts = def.id === 'ensorceleur' ? meta : def.id === 'occultiste' ? manif : []
  const apt = c.classe.aptitudes.find((a) => a.id === (def.id === 'ensorceleur' ? 'metamagie' : 'manifestations-occultes'))
  if (apt) apt.options = opts.map(({ option }) => ({ ...option, ...(def.manifestations?.[option.id] ? { effets: def.manifestations[option.id] } : {}) }))
  ecrire(`classes/${def.id}.json`, c.classe)
  ecrire(`sous-classes/${def.sousClasse.id}.json`, c.sousClasse)
  for (const [k, v] of Object.entries(c.textes)) ajouterTexte(k, v)
  for (const o of opts) ajouterTexte(o.cle, o.texte)
}
writeFileSync(textesFichier, JSON.stringify(textes, null, 2) + '\n')

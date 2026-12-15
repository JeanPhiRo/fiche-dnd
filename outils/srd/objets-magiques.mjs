// Objets magiques de A à Z (SRD 5.2.1 FR) : nom, type, rareté, harmonisation, et texte à la demande.
// Bonus préremplis seulement pour les bonus fixes (décidé au lot 5) : armes, armures et boucliers +N,
// Anneau et Cape de protection, Bracelets de défense, Pierre porte-bonheur ; résistance au choix pour
// l'Anneau et l'Armure de résistance. Tout le reste : texte seul, le joueur règle les propriétés.
import { lignes, ligne, recoller, slug } from './commun.mjs'

const TYPES = 'Anneau|Arme|Armure|Baguette|Bâton|Objet merveilleux|Parchemin|Potion|Sceptre'
const RE_TYPE = new RegExp(`^(${TYPES})( \\(|,).*(commune?|courante?|rare|légendaire|artefact|variable)`)
const GENRE = { Anneau: 'anneau', Arme: 'arme', Armure: 'armure', Baguette: 'baguette', Bâton: 'baton', 'Objet merveilleux': 'merveilleux', Parchemin: 'parchemin', Potion: 'potion', Sceptre: 'sceptre' }
const TOUS = (n) => ({ for: n, dex: n, con: n, int: n, sag: n, cha: n })

function prerempli(nom) {
  const plus = nom.match(/^(Arme|Armure|Bouclier|Projectile) \+1, \+2 ou \+3$/)
  if (plus) return [1, 2, 3].map((n) => ({
    suffixe: ` +${n}`,
    // Projectile : le bonus vaut pour l'attaque faite avec lui ; l'app ne sait pas quelle arme le tire → texte seul.
    magie: plus[1] === 'Arme' ? { attaque: n, degats: n } : plus[1] === 'Projectile' ? undefined : { ca: n },
  }))
  const fixes = {
    'Anneau de protection': { ca: 1, sauvegardes: TOUS(1) },
    'Cape de protection': { ca: 1, sauvegardes: TOUS(1) },
    'Bracelets de défense': { ca: 2 },
    'Pierre porte-bonheur': { sauvegardes: TOUS(1) },
  }
  if (fixes[nom]) return [{ suffixe: '', magie: fixes[nom] }]
  return null
}

export function objetsMagiques() {
  const debut = ligne('Objets magiques de A à Z')
  const fin = ligne('Monstres', debut)
  const bloc = lignes.slice(debut + 1, fin)
  const heads = []
  for (let i = 1; i < bloc.length; i++) if (RE_TYPE.test(bloc[i]) && !/[.:]$/.test(bloc[i - 1].trim()) && bloc[i - 1].length < 60) heads.push(i - 1)
  const objets = [], textes = {}
  heads.forEach((h, k) => {
    // Nom coupé en deux lignes (« Encensoir de contrôle des élémentaires » + « de l’air ») : on recolle.
    const nom = (/^[a-z]/.test(bloc[h]) ? bloc[h - 1].trim() + ' ' : '') + bloc[h].trim()
    const corpsFin = heads[k + 1] !== undefined && /^[a-z]/.test(bloc[heads[k + 1]]) ? heads[k + 1] - 1 : heads[k + 1]
    // La ligne de type peut se poursuivre sur la suivante (« rare » + « (+2) ou très rare (+3) »).
    let j = h + 1, typeTxt = bloc[j]
    while (/^(\(|ou |rare|très rare|légendaire|peu courant)/.test(bloc[j + 1] ?? '') && j < h + 3) { j++; typeTxt += ' ' + bloc[j] }
    const corps = bloc.slice(j + 1, corpsFin ?? bloc.length)
    const type = typeTxt.match(new RegExp(`^(${TYPES})`))[1]
    const harmonisation = /Harmonisation requise/.test(typeTxt + corps.slice(0, 2).join(' '))
    const id = slug(nom)
    const base = { type: GENRE[type], categorie: recoller([typeTxt]).replace(/\s*\(Harmonisation requise[^)]*\)/, ''), harmonisation }
    if (/de résistance$/.test(nom) && (type === 'Anneau' || type === 'Armure')) base.resistanceAuChoix = true
    if (/^Bouclier/.test(nom) || /\(bouclier\)/.test(typeTxt)) base.type = 'bouclier'
    if (/projectile|munitions/i.test(typeTxt)) base.type = 'munitions'
    textes[id] = recoller(corps)
    const variantes = prerempli(nom)
    if (variantes) for (const v of variantes) objets.push({ id: slug(nom.replace(/ \+1, \+2 ou \+3$/, '') + v.suffixe), nom: nom.replace(/ \+1, \+2 ou \+3$/, '') + v.suffixe, texte: id, ...base, ...(v.magie ? { magie: v.magie } : {}) })
    else objets.push({ id, nom, texte: id, ...base })
  })
  return { objets, textes }
}

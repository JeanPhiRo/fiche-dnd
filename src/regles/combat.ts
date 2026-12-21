// RM24 (favoris de la carte Attaques) et lignes d'attaque des armes et des sorts.
import { arme as armeRef, armure as armureRef, colonne, sort as sortRef } from '../referentiel'
import type { Arme } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { maitriseDe, malusEpuisement, modificateur, signe, valeurs } from './caracteristiques'
import { cout, effetSort, incantationPour, sortsDOrigine, type Cout } from './sorts'
import { maitrisesEquipement } from './defense'
import { armeDansCategories } from './categories-armes'
import { bonus, codeActif, effetsSpeciaux, enMode, niveauDeClasse } from './effets'

import { nombreMunitions, typeMunitions } from './munitions'

export type LigneAttaque = {
  id: string // « arme:o4 » ou « sort:flamme-sacree »
  nom: string
  genre: 'Attaque' | 'Sauvegarde'
  badge: string // « Attaque » ou « JS Dex »
  annonce: string // ce que le joueur annonce : « +3 » ou « DD 13 »
  bonus: number | null // bonus du d20 d'attaque, null pour une sauvegarde
  maitrise?: number // arme : bonus de maîtrise compté dans l'attaque (0 = arme non maîtrisée)
  detailAttaque?: string // arme : d'où vient le bonus d'attaque (« Force +3 · maîtrise +2 · magie +1 »)
  detailDegats?: string // arme : d'où vient le bonus fixe des dégâts
  degatsBase?: string // arme : les dégâts de l'arme seule (« 1d8 + 3 »), quand d'autres dégâts s'y ajoutent
  degatsEnPlus?: { de: string; type: string }[] // arme : dégâts d'un autre type (propriété magique, Frappes radiantes)
  degats: string // formule : « 1d6 + 1 »
  typeDegats?: string
  cible?: string // pour une sauvegarde : la caractéristique visée
  portee: string
  sous: string // « Corps à corps · 1,50 m », « Sort niv. 2 · 18 m »
  cout: Cout
  epingle: boolean
  sort?: string
  objet?: string
  botte?: { nom: string; dd: number } // RM39 : botte d'arme maîtrisée, avec son DD (8 + mod + maîtrise)
  critique?: number // plus petit résultat du d20 qui donne un coup critique (20, ou 19/18 pour le Champion)
  attaques?: number // nombre d'attaques par action Attaque (Attaque supplémentaire…)
  sournoise?: string // Attaque sournoise : dés en plus, lancés à part (jamais ajoutés tout seuls)
  rage?: number // dégâts de Rage déjà comptés dans les dégâts
  frenesie?: string // Frénésie (Berserker) : dés en plus une fois par tour, lancés à part
  munitions?: string // arc, arbalète, fronde : le type de munitions (« flèches »), comptées dans le Sac
}

// Retour JeanPhi du 2026-12-18 : le détail d'un bonus, en clair (« Force +3 · maîtrise +2 · magie +1 ») ; les zéros sont omis.
const detail = (parts: [string, number][]) => parts.filter(([, n]) => n).map(([l, n]) => `${l} ${signe(n)}`).join(' · ')

// Lot 7 : ce qui s'ajoute aux armes selon la classe.
const sansArmureNiBouclier = (p: Personnage) => !p.objets.some((o) => o.place === 'equipe' && o.ref && armureRef(o.ref))
// Armes de moine : armes courantes de corps à corps, et armes de guerre de corps à corps Légères.
const armeDeMoine = (a: Arme) => !a.distance && (a.categorie === 'courante' || a.proprietes.some((x) => x.startsWith('Légère')))
// Arts martiaux : dé de la colonne (d6 au niveau 1), si le moine ne porte ni armure ni bouclier.
export function deArtsMartiaux(p: Personnage): number {
  if (!codeActif(p, 'arts-martiaux') || !sansArmureNiBouclier(p)) return 0
  return colonne('moine', niveauDeClasse(p, 'moine'), 'arts-martiaux')
}
const degatsDeRage = (p: Personnage) => (enMode(p, 'rage') && codeActif(p, 'rage') ? colonne('barbare', niveauDeClasse(p, 'barbare'), 'degats-de-rage') : 0)
const desSournoise = (p: Personnage) => (codeActif(p, 'attaque-sournoise') ? colonne('roublard', niveauDeClasse(p, 'roublard'), 'attaque-sournoise') : 0)

// Attaques par action Attaque : 1, puis 2, 3, 4 selon les aptitudes (guerrier 5, 11, 20).
export const nombreAttaques = (p: Personnage) => Math.max(1, ...effetsSpeciaux(p, 'attaques').map((x) => x.effet.nombre ?? 1))
// Coup critique : 20, ou mieux avec Critique amélioré (19) et Critique supérieur (18).
export const critiqueSur = (p: Personnage) => Math.min(20, ...effetsSpeciaux(p, 'critique').map((x) => x.effet.valeur ?? 20))
// RM18 : nombre de bottes d'arme maîtrisables (colonne de la table de classe).
export function bottesMax(p: Personnage): number {
  return p.niveaux.reduce((m, n) => Math.max(m, colonne(n.classe, n.niveau, 'bottes-d-arme')), 0)
}

const NOM_JS: Record<string, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }

export function maitriseArme(p: Personnage, a: Arme): boolean {
  return armeDansCategories(a, maitrisesEquipement(p, 'armes'))
}

// Corps à corps et lancer : FOR ; distance : DEX ; Finesse : la meilleure des deux.
export function ligneArme(p: Personnage, objetId: string, a: Arme): Omit<LigneAttaque, 'epingle'> {
  const v = valeurs(p)
  const fo = modificateur(v.for), de = modificateur(v.dex)
  const finesse = a.proprietes.some((x) => x.startsWith('Finesse'))
  const am = armeDeMoine(a) ? deArtsMartiaux(p) : 0
  // Arts martiaux : le moine peut utiliser la Dextérité, et le dé d'arts martiaux s'il est plus gros.
  const mod = finesse || am ? Math.max(fo, de) : a.distance ? de : fo
  const deArme = am && am > Number(a.degats.de.split('d')[1]) ? `1d${am}` : a.degats.de
  // Rage : bonus aux dégâts des attaques qui utilisent la Force (corps à corps ou lancer).
  const rage = !a.distance && mod === fo ? degatsDeRage(p) : 0
  const sournoise = finesse || a.distance ? desSournoise(p) : 0
  const objet = p.objets.find((o) => o.id === objetId)
  const magie = objet?.magie
  // Style Archerie : +2 aux attaques à distance (armes à distance seulement, pas les armes de lancer).
  const style = a.distance ? bonus(p, 'attaque-distance') : 0
  const pb = maitriseArme(p, a) ? maitriseDe(p) : 0
  const toucher = mod + pb + style + (magie?.attaque ?? 0) + malusEpuisement(p)
  const fixe = mod + (magie?.degats ?? 0) + rage
  const carac = mod === fo && !(a.distance && !finesse && !am) ? 'Force' : 'Dextérité'
  const detailAttaque = [detail([[carac, mod], ['maîtrise', pb], ['Archerie', style], ['magie', magie?.attaque ?? 0], ['épuisement', malusEpuisement(p)]]) || `${carac} +0`,
    pb ? '' : 'arme non maîtrisée'].filter(Boolean).join(' · ')
  const detailDegats = detail([[carac, mod], ['magie', magie?.degats ?? 0], ['Rage', rage]])
  // Lot 8a : Frappes radiantes (paladin 11) : + 1d8 radiants aux armes de corps à corps.
  const radiant = !a.distance && codeActif(p, 'frappes-radiantes') ? ' + 1d8 radiants' : ''
  const enPlus = (magie?.degatsEnPlus ?? []).map((d) => ` + ${d.de} ${d.type}`).join('') + radiant
  const autres = [...(magie?.degatsEnPlus ?? []).map((d) => ({ de: d.de, type: d.type })), ...(radiant ? [{ de: '1d8', type: 'radiants' }] : [])]
  const base = `${deArme}${fixe ? ` ${fixe > 0 ? '+' : '−'} ${Math.abs(fixe)}` : ''}`
  const portee = a.portee ? `${a.portee[0]}/${a.portee[1]} m` : '1,50 m'
  const quantite = objet?.quantite ?? 1
  const munitions = typeMunitions(a)
  const sous = a.distance ? `À distance · ${portee}` : a.portee ? `Lancer · ${portee}` : `Corps à corps · ${portee}`
  const nb = nombreAttaques(p)
  const crit = critiqueSur(p)
  return {
    id: `arme:${objetId}`, nom: objet?.nom || a.nom, genre: 'Attaque', badge: 'Attaque', annonce: signe(toucher), bonus: toucher, maitrise: pb, detailAttaque, ...(detailDegats ? { detailDegats } : {}),
    degats: `${base}${enPlus}`, typeDegats: a.degats.type, ...(autres.length ? { degatsBase: base, degatsEnPlus: autres } : {}),
    portee, sous: `${sous}${munitions ? ` · ${nombreMunitions(p, munitions)} ${munitions}` : ''}${quantite > 1 ? ` · reste ${quantite}` : ''}${nb > 1 ? ` · ${nb} attaques` : ''}${sournoise ? ` · +${sournoise}d6 sournoise` : ''}${rage ? ' · en rage' : ''}`, cout: 'action', objet: objetId,
    ...(p.bottes.includes(a.id) ? { botte: { nom: a.botte, dd: 8 + mod + maitriseDe(p) } } : {}),
    ...(crit < 20 ? { critique: crit } : {}),
    ...(munitions ? { munitions } : {}),
    ...(nb > 1 ? { attaques: nb } : {}),
    ...(sournoise ? { sournoise: `${sournoise}d6` } : {}),
    ...(rage ? { rage } : {}),
    ...(rage && codeActif(p, 'frenesie') ? { frenesie: `${rage}d6` } : {}),
  }
}

// Moine : l'attaque à mains nues avec Arts martiaux (dé de la colonne, Dextérité ou Force), toujours maîtrisée.
export const MAINS_NUES = 'special:mains-nues'
export function ligneMainsNues(p: Personnage): Omit<LigneAttaque, 'epingle'> | null {
  const am = deArtsMartiaux(p)
  if (!am) return null
  const v = valeurs(p)
  const fo = modificateur(v.for), mod = Math.max(fo, modificateur(v.dex))
  const rage = mod === fo ? degatsDeRage(p) : 0
  const toucher = mod + maitriseDe(p) + malusEpuisement(p)
  const fixe = mod + rage
  const carac = mod === fo ? 'Force' : 'Dextérité'
  const detailAttaque = detail([[carac, mod], ['maîtrise', maitriseDe(p)], ['épuisement', malusEpuisement(p)]])
  const detailDegats = detail([[carac, mod], ['Rage', rage]])
  const nb = nombreAttaques(p)
  return {
    id: MAINS_NUES, nom: 'Mains nues', genre: 'Attaque', badge: 'Attaque', annonce: signe(toucher), bonus: toucher, maitrise: maitriseDe(p), detailAttaque, ...(detailDegats ? { detailDegats } : {}),
    degats: `1d${am}${fixe ? ` ${fixe > 0 ? '+' : '−'} ${Math.abs(fixe)}` : ''}`, typeDegats: 'contondants', portee: '1,50 m',
    sous: `Arts martiaux · 1,50 m${nb > 1 ? ` · ${nb} attaques` : ''} · aussi en action bonus`, cout: 'action',
    ...(critiqueSur(p) < 20 ? { critique: critiqueSur(p) } : {}),
    ...(nb > 1 ? { attaques: nb } : {}),
    ...(rage ? { rage } : {}),
  }
}

export function ligneSort(p: Personnage, ref: string, memeSansJet = false): Omit<LigneAttaque, 'epingle'> | null {
  const s = sortRef(ref)
  if (!s || (s.calcul.type === 'aucun' && !memeSansJet)) return null
  const inc = incantationPour(p, ref)
  const e = effetSort(p, s)
  // Sort sans attaque ni sauvegarde (soins, Bénédiction…), affiché seulement s'il est épinglé.
  if (s.calcul.type === 'aucun')
    return {
      id: `sort:${ref}`, nom: s.nom, genre: 'Attaque', badge: e.soins ? 'Soins' : 'Sort', annonce: e.soins ?? '', bonus: null, degats: '',
      portee: s.portee, sous: `${s.niveau === 0 ? 'Sort mineur' : `Sort niv. ${s.niveau}`} · ${s.portee}`, cout: cout(s.incantation), sort: ref,
    }
  const sauvegarde = s.calcul.type === 'sauvegarde'
  const carac = s.calcul.carac
  return {
    id: `sort:${ref}`, nom: s.nom, genre: sauvegarde ? 'Sauvegarde' : 'Attaque',
    badge: sauvegarde && carac ? `JS ${carac[0].toUpperCase()}${carac.slice(1)}` : 'Attaque',
    annonce: sauvegarde ? `DD ${inc.dd}` : signe(inc.attaque + malusEpuisement(p)), bonus: sauvegarde ? null : inc.attaque + malusEpuisement(p),
    degats: e.degats ?? '', typeDegats: e.typeDegats,
    cible: sauvegarde && carac ? NOM_JS[carac] : undefined,
    portee: s.portee, sous: `${s.niveau === 0 ? 'Sort mineur' : `Sort niv. ${s.niveau}`} · ${s.portee}`, cout: cout(s.incantation), sort: ref,
  }
}

// RM24 (revue par JeanPhi le 2026-12-14) : l'écran Combat montre exactement les lignes épinglées,
// sans limite ni remplissage automatique. Une épingle n'apparaît que si l'arme est équipée ou le sort préparé.
export function attaques(p: Personnage): { favoris: LigneAttaque[] } {
  const favoris: LigneAttaque[] = []
  for (const id of p.favoris.epingles) {
    const [genre, ref] = id.split(':')
    if (genre === 'arme') {
      const o = p.objets.find((x) => x.id === ref && x.place === 'equipe')
      const a = o?.ref ? armeRef(o.ref) : undefined
      if (a) favoris.push({ ...ligneArme(p, o!.id, a), epingle: true })
    } else if (id === MAINS_NUES) {
      const l = ligneMainsNues(p)
      if (l) favoris.push({ ...l, epingle: true })
    } else if (genre === 'sort' && (p.sorts.some((s) => s.ref === ref && s.prepare) || sortsDOrigine(p).some((s) => s.ref === ref))) {
      const l = ligneSort(p, ref, true)
      if (l) favoris.push({ ...l, epingle: true })
    }
  }
  // Les armes d'abord, puis les sorts, chaque groupe par ordre alphabétique.
  favoris.sort((a, b) => Number(!!a.sort) - Number(!!b.sort) || a.nom.localeCompare(b.nom, 'fr'))
  return { favoris }
}

// Épingles proposées à la création (et aux fiches d'avant cette règle) : armes équipées,
// sorts mineurs et sorts préparés à attaque ou sauvegarde.
export function epinglesParDefaut(p: Personnage): string[] {
  const armes = p.objets.filter((o) => o.place === 'equipe' && o.ref && armeRef(o.ref)).map((o) => `arme:${o.id}`)
  const refs = [...new Set([...p.sorts.filter((s) => s.prepare).map((s) => s.ref), ...sortsDOrigine(p).map((s) => s.ref)])]
  const sorts = refs.filter((r) => sortRef(r) && sortRef(r)!.calcul.type !== 'aucun').map((r) => `sort:${r}`)
  return [...armes, ...(deArtsMartiaux(p) ? [MAINS_NUES] : []), ...sorts]
}

// RM24 : épingler ou désépingler une ligne de la carte Attaques (« arme:o4 », « sort:injonction »).
export function basculerEpingle(p: Personnage, id: string): Personnage {
  const epingle = p.favoris.epingles.includes(id)
  const q = { ...p, favoris: { ...p.favoris, epingles: epingle ? p.favoris.epingles.filter((x) => x !== id) : [...p.favoris.epingles, id] } }
  // Retour JeanPhi du 2026-12-18 : épingler une arme l'équipe ; la désépingler la range dans le sac.
  const objet = id.startsWith('arme:') ? id.slice(5) : null
  return objet ? { ...q, objets: q.objets.map((o) => (o.id === objet ? { ...o, place: epingle ? 'sac' as const : 'equipe' as const } : o)) } : q
}

// Équiper une arme l'épingle sur l'écran Combat ; la ranger dans le sac retire son épingle (décidé par JeanPhi le 2026-12-18).
export function rangerObjet(p: Personnage, id: string, place: 'equipe' | 'sac'): Personnage {
  const q = { ...p, objets: p.objets.map((o) => (o.id === id ? { ...o, place } : o)) }
  const o = q.objets.find((x) => x.id === id)
  if (!o?.ref || !armeRef(o.ref)) return q
  const sans = q.favoris.epingles.filter((x) => x !== `arme:${id}`)
  return { ...q, favoris: { ...q.favoris, epingles: place === 'sac' ? sans : [...sans, `arme:${id}`] } }
}

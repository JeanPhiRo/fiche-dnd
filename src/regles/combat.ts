// RM24 (favoris de la carte Attaques) et lignes d'attaque des armes et des sorts.
import { arme as armeRef, classes, sort as sortRef } from '../referentiel'
import type { Arme } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { bonusMaitrise, modificateur, niveauTotal, signe, valeurs } from './caracteristiques'
import { cout, effetSort, incantation, type Cout } from './sorts'

export type LigneAttaque = {
  id: string // « arme:o4 » ou « sort:flamme-sacree »
  nom: string
  genre: 'Attaque' | 'Sauvegarde'
  badge: string // « Attaque » ou « JS Dex »
  annonce: string // ce que le joueur annonce : « +3 » ou « DD 13 »
  bonus: number | null // bonus du d20 d'attaque, null pour une sauvegarde
  degats: string // formule : « 1d6 + 1 »
  typeDegats?: string
  cible?: string // pour une sauvegarde : la caractéristique visée
  portee: string
  sous: string // « Corps à corps · 1,50 m », « Sort niv. 2 · 18 m »
  cout: Cout
  epingle: boolean
  sort?: string
  objet?: string
}

const NOM_JS: Record<string, string> = { for: 'Force', dex: 'Dextérité', con: 'Constitution', int: 'Intelligence', sag: 'Sagesse', cha: 'Charisme' }

export function maitriseArme(p: Personnage, a: Arme): boolean {
  const cats = new Set(p.niveaux.flatMap((n) => classes[n.classe]?.armes ?? []))
  if (p.choix.some((c) => c.type === 'option' && c.ref === 'protecteur')) cats.add('guerre')
  return cats.has(a.categorie === 'courante' ? 'courantes' : 'guerre')
}

// Corps à corps et lancer : FOR ; distance : DEX ; Finesse : la meilleure des deux.
export function ligneArme(p: Personnage, objetId: string, a: Arme): Omit<LigneAttaque, 'epingle'> {
  const v = valeurs(p)
  const fo = modificateur(v.for), de = modificateur(v.dex)
  const finesse = a.proprietes.some((x) => x.startsWith('Finesse'))
  const mod = finesse ? Math.max(fo, de) : a.distance ? de : fo
  const bonus = mod + (maitriseArme(p, a) ? bonusMaitrise(niveauTotal(p)) : 0)
  const portee = a.portee ? `${a.portee[0]}/${a.portee[1]} m` : '1,50 m'
  const quantite = p.objets.find((o) => o.id === objetId)?.quantite ?? 1
  const sous = a.distance ? `À distance · ${portee}` : a.portee ? `Lancer · ${portee}` : `Corps à corps · ${portee}`
  return {
    id: `arme:${objetId}`, nom: a.nom, genre: 'Attaque', badge: 'Attaque', annonce: signe(bonus), bonus,
    degats: `${a.degats.de}${mod ? ` ${mod > 0 ? '+' : '−'} ${Math.abs(mod)}` : ''}`, typeDegats: a.degats.type,
    portee, sous: quantite > 1 ? `${sous} · reste ${quantite}` : sous, cout: 'action', objet: objetId,
  }
}

export function ligneSort(p: Personnage, ref: string, memeSansJet = false): Omit<LigneAttaque, 'epingle'> | null {
  const s = sortRef(ref)
  if (!s || (s.calcul.type === 'aucun' && !memeSansJet)) return null
  const inc = incantation(p)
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
    annonce: sauvegarde ? `DD ${inc.dd}` : signe(inc.attaque), bonus: sauvegarde ? null : inc.attaque,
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
    } else if (genre === 'sort' && p.sorts.some((s) => s.ref === ref && s.prepare)) {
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
  const sorts = p.sorts.filter((s) => s.prepare && sortRef(s.ref) && sortRef(s.ref)!.calcul.type !== 'aucun').map((s) => `sort:${s.ref}`)
  return [...armes, ...sorts]
}

// RM24 : épingler ou désépingler une ligne de la carte Attaques (« arme:o4 », « sort:injonction »).
export function basculerEpingle(p: Personnage, id: string): Personnage {
  const epingle = p.favoris.epingles.includes(id)
  return { ...p, favoris: { ...p.favoris, epingles: epingle ? p.favoris.epingles.filter((x) => x !== id) : [...p.favoris.epingles, id] } }
}

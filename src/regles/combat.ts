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
  annonce: string // ce que le joueur annonce : « +3 » ou « DD 13 »
  degats: string
  cible?: string // pour une sauvegarde : la caractéristique visée
  portee: string
  cout: Cout
  epingle: boolean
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
  const portee = a.portee ? `${a.portee[0]} m / ${a.portee[1]} m` : '1,50 m'
  return {
    id: `arme:${objetId}`, nom: a.nom, genre: 'Attaque', annonce: signe(bonus),
    degats: `${a.degats.de}${mod ? ` ${mod > 0 ? '+' : '−'} ${Math.abs(mod)}` : ''} ${a.degats.type}`,
    portee, cout: 'action',
  }
}

export function ligneSort(p: Personnage, ref: string): Omit<LigneAttaque, 'epingle'> | null {
  const s = sortRef(ref)
  if (!s || s.calcul.type === 'aucun') return null
  const inc = incantation(p)
  const e = effetSort(p, s)
  const sauvegarde = s.calcul.type === 'sauvegarde'
  return {
    id: `sort:${ref}`, nom: s.nom, genre: sauvegarde ? 'Sauvegarde' : 'Attaque',
    annonce: sauvegarde ? `DD ${inc.dd}` : signe(inc.attaque),
    degats: e.degats ? `${e.degats} ${e.typeDegats}` : 'Voir le sort',
    cible: sauvegarde && s.calcul.carac ? NOM_JS[s.calcul.carac] : undefined,
    portee: s.portee, cout: cout(s.incantation),
  }
}

export const MAX_AUTO = 5

// RM24 : épinglés toujours affichés ; le remplissage automatique (armes équipées, sorts mineurs,
// sorts préparés à attaque ou sauvegarde) complète jusqu'à 5 lignes. « Tout voir » montre le reste.
export function attaques(p: Personnage): { favoris: LigneAttaque[]; autres: LigneAttaque[] } {
  const toutes: Omit<LigneAttaque, 'epingle'>[] = []
  for (const o of p.objets) {
    const a = o.place === 'equipe' && o.ref ? armeRef(o.ref) : undefined
    if (a) toutes.push(ligneArme(p, o.id, a))
  }
  const sortsTries = p.sorts.filter((s) => s.prepare)
    .map((s) => ({ s, ref: sortRef(s.ref) })).filter((x) => x.ref)
    .sort((a, b) => a.ref!.niveau - b.ref!.niveau || a.ref!.nom.localeCompare(b.ref!.nom, 'fr'))
  for (const { s } of sortsTries) { const l = ligneSort(p, s.ref); if (l) toutes.push(l) }

  const epingles = p.favoris.epingles.map((id) => toutes.find((l) => l.id === id)).filter((l) => !!l).map((l) => ({ ...l, epingle: true }))
  const reste = toutes.filter((l) => !p.favoris.epingles.includes(l.id))
  const auto = reste.filter((l) => !p.favoris.retires.includes(l.id)).slice(0, Math.max(0, MAX_AUTO - epingles.length)).map((l) => ({ ...l, epingle: false }))
  const favoris = [...epingles, ...auto]
  const autres = reste.filter((l) => !auto.some((a) => a.id === l.id)).map((l) => ({ ...l, epingle: false }))
  return { favoris, autres }
}

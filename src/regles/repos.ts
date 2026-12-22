// RM9 (repos court), RM10 (repos long), dés de vie et ressources.
import { classes, sousClasses, type Regle } from '../referentiel'
import type { Personnage } from '../donnees/personnage'
import { maitriseDe, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { appliquerSoins, pvMax } from './defense'
import { emplacements, rendreEmplacements, rouvrirPreparation } from './sorts'
import { codeActif, effetsSpeciaux, niveauDeClasse, ressources as ressourcesBrutes, type Ressource } from './effets'

// Capacités à utilisations limitées du personnage (Conduit divin, Second souffle, Fougue…).
export const modsDe = (p: Personnage) => Object.fromEntries(Object.entries(valeurs(p)).map(([c, v]) => [c, modificateur(v)]))
// Lot 8b : la Réserve arcanique se compte en « Points de sorcellerie ».
const NOMS_RESSOURCES: Record<string, string> = { 'reserve-arcanique': 'Points de sorcellerie' }
export const ressources = (p: Personnage): Ressource[] =>
  ressourcesBrutes(p, maitriseDe(p), modsDe(p)).map((r) => (NOMS_RESSOURCES[r.id] ? { ...r, nom: NOMS_RESSOURCES[r.id] } : r))

// Dépenser ou rendre des utilisations : p.ressources compte les utilisations dépensées.
export function changerRessource(p: Personnage, id: string, restants: number): Personnage {
  const r = ressources(p).find((x) => x.id === id)
  if (!r) return p
  return { ...p, ressources: { ...p.ressources, [id]: Math.min(r.total, Math.max(0, r.total - restants)) } }
}

// Utiliser une capacité : une utilisation en moins (rien si plus aucune).
// Second souffle lance aussi 1d10 + niveau de guerrier et rend ces PV (sans dépasser le max).
export type Usage = { perso: Personnage; soins?: { des: number[]; fixe: number; total: number; avant: number; apres: number } }
export function utiliserRessource(p: Personnage, id: string, tirer: (faces: number) => number, nombre = 1): Usage | null {
  const r = ressources(p).find((x) => x.id === id)
  if (!r || r.restants === 0) return null
  // Lot 8a : une réserve (Imposition des mains) se dépense par plusieurs points à la fois.
  const q = changerRessource(p, id, Math.max(0, r.restants - Math.max(1, nombre)))
  // Rage : le mode s'active ; on ne peut pas se concentrer en rage.
  if (id === 'rage') return { perso: { ...q, modes: [...new Set([...(q.modes ?? []), 'rage'])], concentration: null } }
  // Lot 8b : Sorcellerie innée s'active pour 1 minute (DD +1, Avantage aux attaques de sort).
  if (id === 'sorcellerie-innee') return { perso: { ...q, modes: [...new Set([...(q.modes ?? []), 'sorcellerie-innee'])] } }
  // Rouerie magique : la moitié des emplacements de pacte (arrondie au supérieur), tous au niveau 20 (Maître de l'occulte).
  if (id === 'rouerie-magique') {
    const e = emplacements(q).find((x) => x.pacte)
    return { perso: e ? rendreEmplacements(q, e.niveau, niveauDeClasse(q, 'occultiste') >= 20 ? e.total : Math.ceil(e.total / 2)) : q }
  }
  // Restauration ensorcelée : la moitié du niveau d'ensorceleur (arrondie à l'inférieur) en points de sorcellerie.
  if (id === 'restauration-ensorcelee') {
    const pts = ressources(q).find((x) => x.id === 'reserve-arcanique')
    return { perso: pts ? changerRessource(q, pts.id, Math.min(pts.total, pts.restants + Math.floor(niveauDeClasse(q, 'ensorceleur') / 2))) : q }
  }
  if (id !== 'second-souffle') return { perso: q }
  const de = tirer(10), fixe = niveauDeClasse(p, 'guerrier')
  const pv = appliquerSoins(q, de + fixe)
  return { perso: { ...q, pv }, soins: { des: [de], fixe, total: de + fixe, avant: p.pv.actuels, apres: pv.actuels } }
}

// Lot 9 (RM40) : les dés de vie se comptent par type (« 4d8 + 1d10 ») ; un groupe par nombre de faces,
// dans l'ordre des classes. `faces`, `total` et `restants` résument le tout (faces : celles de la première classe).
export type GroupeDes = { faces: number; total: number; restants: number }
const depensesParFaces = (p: Personnage): Record<string, number> =>
  p.desDeVieParFaces ?? { [String(classes[p.niveaux[0].classe]?.deDeVie ?? 8)]: p.desDeVieDepenses }
export function desDeVie(p: Personnage) {
  const total = niveauTotal(p)
  const dep = depensesParFaces(p)
  const groupes: GroupeDes[] = []
  for (const n of p.niveaux) {
    const f = classes[n.classe]?.deDeVie ?? 8
    const g = groupes.find((x) => x.faces === f)
    if (g) g.total += n.niveau
    else groupes.push({ faces: f, total: n.niveau, restants: 0 })
  }
  for (const g of groupes) g.restants = Math.max(0, g.total - (dep[String(g.faces)] ?? 0))
  return { faces: groupes[0]?.faces ?? 8, total, restants: groupes.reduce((t, g) => t + g.restants, 0), modCon: modificateur(valeurs(p).con), groupes }
}
// « 4d8 + 1d10 »
export const texteDesDeVie = (p: Personnage) => desDeVie(p).groupes.map((g) => `${g.total}d${g.faces}`).join(' + ')

// Conduit divin : utilisations d'après la table, restantes = total − dépensées (p.ressources compte les dépenses).
// Lot 9 : `id` = la ressource (« conduit-divin », ou « paladin:conduit-divin » pour un clerc/paladin) ; `classe` = celle qui la donne.
export function conduitDivin(p: Personnage, id = 'conduit-divin') {
  const r = ressources(p).find((x) => x.id === id)
  return { id, total: r?.total ?? 0, restants: r?.restants ?? 0, classe: r?.source.classe ?? (niveauDeClasse(p, 'clerc') ? 'clerc' : 'paladin') }
}
export const estConduitDivin = (id: string) => id === 'conduit-divin' || id.endsWith(':conduit-divin')

// Un dé de vie dépensé pendant un repos court : résultat du dé + CON (au moins 0), sans dépasser le maximum.
// Lot 9 : `faces` choisit le type de dé en multiclassage (par défaut, le premier groupe qui en a encore).
export function depenserDeDeVie(p: Personnage, resultat: number, faces?: number): Personnage | null {
  const d = desDeVie(p)
  const g = d.groupes.find((x) => (faces ? x.faces === faces : x.restants > 0))
  if (!g || g.restants <= 0) return null
  const gain = Math.max(0, resultat + d.modCon)
  const dep = depensesParFaces(p)
  return { ...p, desDeVieDepenses: p.desDeVieDepenses + 1, desDeVieParFaces: { ...dep, [String(g.faces)]: (dep[String(g.faces)] ?? 0) + 1 },
    pv: { ...p.pv, actuels: Math.min(pvMax(p), p.pv.actuels + gain) } }
}

// RM9 : repos court. Les capacités « repos court » reviennent toutes ; celles qui en regagnent une partie
// (Conduit divin, Second souffle : 1) la regagnent. Les dés de vie se dépensent à part.
export function reposCourt(p: Personnage): Personnage {
  const r = { ...p.ressources }
  for (const x of ressources(p)) {
    if (!r[x.id]) continue
    if (x.recharge === 'repos-court') delete r[x.id]
    else if (x.reposCourt) r[x.id] = Math.max(0, r[x.id] - x.reposCourt)
  }
  // Lot 8b (RM55) : les emplacements de Magie de pacte reviennent au repos court.
  const emplacementsDepenses = { ...p.emplacementsDepenses }
  delete emplacementsDepenses.pacte
  // Un repos (une heure au moins) met fin aux modes (Rage : 10 minutes au plus).
  return { ...p, ressources: r, modes: [], emplacementsDepenses }
}

// RM10 : repos long. Tout revient ; épuisement −1 ; Ingénieux (humain) rend l'Inspiration héroïque.
export function reposLong(p: Personnage): Personnage {
  const ingenieux = codeActif(p, 'inspiration-repos-long')
  // RM53 : le repos long rouvre la préparation, sauf pour les classes qui changent un sort par niveau (lot 9 : par classe).
  return rouvrirPreparation({
    ...p,
    pv: { actuels: pvMax(p), temporaires: 0 },
    desDeVieDepenses: 0,
    ...(p.desDeVieParFaces ? { desDeVieParFaces: {} } : {}),
    emplacementsDepenses: {},
    // Lot 8b : les emplacements créés avec des points de sorcellerie disparaissent.
    emplacementsCrees: {},
    ressources: {},
    modes: [],
    sortGratuitUtilise: false,
    epuisement: Math.max(0, p.epuisement - 1),
    inspiration: ingenieux ? true : p.inspiration,
    jetsContreLaMort: { reussites: 0, echecs: 0 },
  }, 'repos-long')
}

// Ce que le repos long change, pour l'écran « avant → après » : seules les valeurs qui bougent.
export function changementsReposLong(p: Personnage): { libelle: string; avant: string; apres: string }[] {
  const apres = reposLong(p)
  const lignes: { libelle: string; avant: string; apres: string }[] = []
  const max = pvMax(p)
  if (p.pv.actuels !== max) lignes.push({ libelle: 'Points de vie', avant: `${p.pv.actuels}`, apres: `${max}` })
  if (p.desDeVieDepenses) lignes.push({ libelle: 'Dés de vie', avant: `${desDeVie(p).restants}`, apres: `${desDeVie(apres).restants}` })
  const emp = Object.values(p.emplacementsDepenses).reduce((a, b) => a + b, 0)
  if (emp) lignes.push({ libelle: 'Emplacements de sort', avant: `${emp} dépensé${emp > 1 ? 's' : ''}`, apres: 'tous' })
  for (const r of ressources(p)) if (r.restants < r.total) lignes.push({ libelle: r.nom, avant: `${r.restants}`, apres: `${r.total}` })
  if (!p.inspiration && apres.inspiration) lignes.push({ libelle: 'Inspiration héroïque', avant: 'non', apres: 'oui' })
  if (p.epuisement) lignes.push({ libelle: 'Épuisement', avant: `${p.epuisement}`, apres: `${apres.epuisement}` })
  return lignes
}

// Options du Conduit divin du clerc (SRD 5.2.1) avec les valeurs calculées pour ce personnage.
export type OptionConduit = { id: string; nom: string; sous: string; resume: string; regle: Regle; des?: string }

// Lot 9 : `classe` = la classe du Conduit divin ouvert (clerc ou paladin) ; par défaut, celle qui en a un.
export function optionsConduit(p: Personnage, dd: number, modSag: number, classe?: string): OptionConduit[] {
  const nivClerc = niveauDeClasse(p, 'clerc')
  const nivPaladin = niveauDeClasse(p, 'paladin')
  if (nivClerc === 0 && nivPaladin === 0) return []
  const niv = classe === 'paladin' ? 0 : nivClerc
  const nbDes = 1 + [7, 13, 18].filter((x) => niv >= x).length
  // Lot 8a : le Conduit divin du paladin commence par Perception divine.
  const res: OptionConduit[] = niv === 0 ? [
    { id: 'perception-divine', nom: 'Perception divine', sous: 'Action bonus · 18 m',
      resume: 'Pendant 10 minutes, tu sais où se trouvent les Célestes, Fiélons et Morts-vivants à 18 m, et les lieux ou objets consacrés ou profanés.', regle: { cle: 'paladin:conduit-divin', debut: 'Perception divine.' } },
  ] : [
    { id: 'etincelle-divine', nom: 'Étincelle divine', sous: 'Action · 9 m', des: `${nbDes}d8 + ${modSag}`,
      resume: `${nbDes}d8 + ${modSag} : soigne une créature, ou la blesse (JS Con, DD ${dd}, moitié si réussi).`, regle: { cle: 'clerc:conduit-divin', debut: 'Étincelle divine.', fin: 'Renvoi des morts-vivants.' } },
    { id: 'renvoi-des-morts-vivants', nom: 'Renvoi des morts-vivants', sous: 'Action · 9 m',
      resume: `Les morts-vivants qui ratent un JS Sag (DD ${dd}) fuient, effrayés et neutralisés, pendant 1 minute.`, regle: { cle: 'clerc:conduit-divin', debut: 'Renvoi des morts-vivants.' } },
  ]
  // Options apportées par une sous-classe : Survivance a son calcul, les autres (créées ou venues d'un pack) renvoient à leur règle.
  for (const { source } of effetsSpeciaux(p, 'option-conduit-divin')) {
    if (res.some((o) => o.id === source.id)) continue
    if (source.classe && source.classe !== (niv ? 'clerc' : 'paladin')) continue
    if (source.id === 'survivance') {
      res.push({ id: 'survivance', nom: 'Survivance (Vie)', sous: 'Action · 9 m',
        resume: `${5 * niv} PV à répartir entre les alliés en péril, sans dépasser la moitié de leurs PV max.`, regle: { cle: 'domaine-de-la-vie:survivance' } })
      continue
    }
    if (source.type === 'classe') {
      res.push({ id: source.id, nom: source.nom, sous: classes[source.classe ?? '']?.nom ?? 'Classe',
        resume: 'Option de ta classe. Touche « Lire la règle » pour savoir ce qu’elle fait.', regle: { cle: `${source.classe}:${source.id}` } })
      continue
    }
    const sc = p.niveaux.find((n) => n.classe === source.classe)?.sousClasse ?? ''
    res.push({ id: source.id, nom: source.nom, sous: sousClasses[sc]?.nom ?? 'Sous-classe',
      resume: 'Option de ta sous-classe. Touche « Lire la règle » pour savoir ce qu’elle fait.', regle: { cle: `${sc}:${source.id}` } })
  }
  return res
}

// Second souffle du guerrier : 1d10 + niveau de guerrier.
export const secondSouffle = (p: Personnage) => `1d10 + ${niveauDeClasse(p, 'guerrier')}`

// Ce que le repos court rend : les capacités qui remontent (avant → après).
export function gainsReposCourt(p: Personnage): { nom: string; avant: number; apres: number }[] {
  const q = reposCourt(p)
  const apres = ressources(q)
  const pacte = emplacements(p).find((x) => x.pacte), pacteApres = emplacements(q).find((x) => x.pacte)
  return [
    ...(pacte && pacteApres && pacteApres.restants > pacte.restants ? [{ nom: 'Emplacements de pacte', avant: pacte.restants, apres: pacteApres.restants }] : []),
    ...ressources(p).flatMap((r) => { const a = apres.find((x) => x.id === r.id)!; return a.restants > r.restants ? [{ nom: r.nom, avant: r.restants, apres: a.restants }] : [] }),
  ]
}

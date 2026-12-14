// RM9 (repos court), RM10 (repos long), dés de vie et ressources.
import { aptitudes, classes } from '../referentiel'
import type { Personnage } from '../donnees/personnage'
import { modificateur, niveauTotal, valeurs } from './caracteristiques'
import { pvMax } from './defense'

export function desDeVie(p: Personnage) {
  const n = p.niveaux[0]
  const total = niveauTotal(p)
  return { faces: classes[n.classe].deDeVie, total, restants: total - p.desDeVieDepenses, modCon: modificateur(valeurs(p).con) }
}

// Conduit divin : utilisations d'après la table, restantes = total − dépensées (p.ressources compte les dépenses).
export function conduitDivin(p: Personnage) {
  const n = p.niveaux[0]
  const total = classes[n.classe].progression[n.niveau - 1].conduit
  return { total, restants: Math.max(0, total - (p.ressources['conduit-divin'] ?? 0)) }
}

// Un dé de vie dépensé pendant un repos court : résultat du dé + CON (au moins 0), sans dépasser le maximum.
export function depenserDeDeVie(p: Personnage, resultat: number): Personnage | null {
  const d = desDeVie(p)
  if (d.restants <= 0) return null
  const gain = Math.max(0, resultat + d.modCon)
  return { ...p, desDeVieDepenses: p.desDeVieDepenses + 1, pv: { ...p.pv, actuels: Math.min(pvMax(p), p.pv.actuels + gain) } }
}

// RM9 : repos court. Le conduit divin récupère 1 utilisation. Les dés de vie se dépensent à part.
export function reposCourt(p: Personnage): Personnage {
  const r = { ...p.ressources }
  if (r['conduit-divin']) r['conduit-divin'] -= 1
  return { ...p, ressources: r }
}

// RM10 : repos long. Tout revient ; épuisement −1 ; Ingénieux (humain) rend l'Inspiration héroïque.
export function reposLong(p: Personnage): Personnage {
  const ingenieux = p.origine.espece === 'humain'
  return {
    ...p,
    pv: { actuels: pvMax(p), temporaires: 0 },
    desDeVieDepenses: 0,
    emplacementsDepenses: {},
    ressources: {},
    sortGratuitUtilise: false,
    preparationOuverte: true,
    epuisement: Math.max(0, p.epuisement - 1),
    inspiration: ingenieux ? true : p.inspiration,
    jetsContreLaMort: { reussites: 0, echecs: 0 },
  }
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
  const cd = conduitDivin(p)
  if (cd.restants < cd.total) lignes.push({ libelle: 'Conduit divin', avant: `${cd.restants}`, apres: `${cd.total}` })
  if (!p.inspiration && apres.inspiration) lignes.push({ libelle: 'Inspiration héroïque', avant: 'non', apres: 'oui' })
  if (p.epuisement) lignes.push({ libelle: 'Épuisement', avant: `${p.epuisement}`, apres: `${apres.epuisement}` })
  return lignes
}

// Options du Conduit divin du clerc (SRD 5.2.1) avec les valeurs calculées pour ce personnage.
export type OptionConduit = { id: string; nom: string; sous: string; resume: string; texte: string; des?: string }
export function optionsConduit(p: Personnage, dd: number, modSag: number): OptionConduit[] {
  const niv = p.niveaux.find((n) => n.classe === 'clerc')?.niveau ?? 0
  const texte = (id: string) => aptitudes.find((a) => a.id === id)?.texte ?? ''
  const general = texte('conduit-divin')
  const partie = (debut: string, fin?: string) => { const i = general.indexOf(debut); const j = fin ? general.indexOf(fin) : -1; return general.slice(i, j > i ? j : undefined).trim() }
  const nbDes = 1 + [7, 13, 18].filter((x) => niv >= x).length
  const res: OptionConduit[] = [
    { id: 'etincelle-divine', nom: 'Étincelle divine', sous: 'Action · 9 m', des: `${nbDes}d8 + ${modSag}`,
      resume: `${nbDes}d8 + ${modSag} : soigne une créature, ou la blesse (JS Con, DD ${dd}, moitié si réussi).`, texte: partie('Étincelle divine.', 'Renvoi des morts-vivants.') },
    { id: 'renvoi-des-morts-vivants', nom: 'Renvoi des morts-vivants', sous: 'Action · 9 m',
      resume: `Les morts-vivants qui ratent un JS Sag (DD ${dd}) fuient, effrayés et neutralisés, pendant 1 minute.`, texte: partie('Renvoi des morts-vivants.') },
  ]
  if (p.niveaux.some((n) => n.sousClasse === 'domaine-de-la-vie') && niv >= 3)
    res.push({ id: 'survivance', nom: 'Survivance (Vie)', sous: 'Action · 9 m',
      resume: `${5 * niv} PV à répartir entre les alliés en péril, sans dépasser la moitié de leurs PV max.`, texte: texte('survivance') })
  return res
}

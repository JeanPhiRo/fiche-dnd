// Lot 5 (maquette 7) : l'écran Capacités. Tout ce que le personnage sait faire, groupé par origine,
// avec la clé du texte du SRD et, en phrases, ce que l'app en fait (calcul, choix, ou texte seul).
import { classes, dons, especes, langues, sort, sousClasses } from '../referentiel'
import type { Effet } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { bonus, degatsResistance, languesConnues, ressources as ressourcesBrutes } from './effets'
import { maitriseDe, maitrisesOutils, modificateur, NOM_CARAC, sauvegardesMaitrisees, valeurs } from './caracteristiques'
import { maitrisesEquipement } from './defense'
import { formatMetres } from './inventaire'
import type { FamilleTextes } from '../referentiel'

export type Capacite = {
  id: string
  nom: string
  option?: string // option choisie (Ordre divin : Protecteur, lignage…)
  niveau?: number
  texte?: { famille: FamilleTextes; cle: string }
  applique: string[] // ce que l'app fait pour toi ; vide = texte seul
  ressource?: string // id de la ressource (pastilles et Utiliser)
}
export type Groupe = { titre: string; capacites: Capacite[] }

const CIBLES: Record<string, (v: number) => string> = {
  vitesse: (v) => `Vitesse +${formatMetres(v)}`,
  'pv-max-par-niveau': (v) => `+${v} PV max par niveau`,
  'pv-max': (v) => `+${v} PV max`,
  'ca-en-armure': (v) => `+${v} à la CA quand tu portes une armure`,
  'attaque-distance': (v) => `+${v} aux attaques avec une arme à distance`,
  'vision-dans-le-noir': (v) => `Vision dans le noir portée à +${formatMetres(v)}`,
}
const CODES: Record<string, string> = {
  'disciple-de-la-vie': 'Tes sorts de soins rendent 2 + niveau du sort en plus : déjà compté',
  'option-conduit-divin': 'Option ajoutée à ton Conduit divin',
  'sort-mineur-en-plus': 'Un sort mineur de plus',
  'thaumaturge-competences': 'Ta Sagesse s’ajoute à Arcanes et Religion : déjà compté',
  'initiative-maitrise': 'Ton bonus de maîtrise s’ajoute à l’initiative : déjà compté',
  'inspiration-repos-long': 'L’inspiration héroïque revient à chaque repos long',
  'relance-1-soins': 'Sur les dés de soins de tes sorts, un 1 est relancé tout seul (on garde le nouveau résultat)',
  attaques: 'Le nombre d’attaques par action est affiché sur tes armes',
  critique: 'Coup critique élargi : déjà compté sur tes armes',
  'bottes-d-arme': 'Bottes d’arme affichées sur tes armes, avec leur DD',
  'incantation-puissante': 'Ta Sagesse s’ajoute aux dégâts de tes sorts mineurs de Clerc : déjà compté',
  'argot-des-voleurs': 'L’argot des voleurs est ajouté à tes langues, avec une autre langue au choix',
  druidique: 'Le druidique est ajouté à tes langues',
  'don-origine': 'Don choisi à la création',
  'don-general': 'Choisie à la montée de niveau',
  'don-style': 'Style choisi',
  'don-epique': 'Choisie à la montée de niveau',
  'initie-a-la-magie': 'Tes sorts sont dans l’écran Sorts',
}
const DOMAINES: Record<string, string> = { armes: 'armes', armures: 'armures', competence: 'compétence', 'competence-ou-outil': 'compétences ou outils', outil: 'outil', sauvegarde: 'sauvegarde' }

function phrases(p: Personnage, effets: Effet[] | undefined): string[] {
  const res: string[] = []
  for (const e of effets ?? []) {
    switch (e.type) {
      case 'bonus': res.push(CIBLES[e.cible]?.(e.valeur) ?? `${e.cible} +${e.valeur}`); break
      case 'maitrise': res.push(e.valeurs?.length ? `Maîtrise (${DOMAINES[e.domaine]}) : ${e.valeurs.join(', ')}` : `Maîtrise (${DOMAINES[e.domaine]}) au choix`); break
      case 'sort': res.push(`Sort : ${sort(e.sort)?.nom ?? e.sort}${e.niveau && e.niveau > 1 ? ` (dès le niveau ${e.niveau})` : ''}${e.gratuit ? ', gratuit une fois par repos long' : ''} — dans l’écran Sorts`); break
      case 'resistance': res.push(`Résistance aux dégâts de ${degatsResistance(p, e.degats)}`); break
      case 'utilisations': res.push('Utilisations suivies dans Ressources (Combat)'); break
      case 'caracteristique': break
      case 'special': if (CODES[e.code]) res.push(CODES[e.code]); break
    }
  }
  return res
}

export function visionDansLeNoir(p: Personnage): number {
  // Lot 8c : un bonus (Vision ombreuse) donne aussi la vision dans le noir à une espèce qui ne l'a pas.
  return (especes[p.origine.espece]?.visionDansLeNoir ?? 0) + bonus(p, 'vision-dans-le-noir')
}

export function listeCapacites(p: Personnage): Groupe[] {
  const options = new Map(p.choix.filter((c) => c.type === 'option').map((c) => [c.source, c.ref]))
  const ress = new Set(ressourcesBrutes(p, maitriseDe(p), Object.fromEntries(Object.entries(valeurs(p)).map(([c, v]) => [c, modificateur(v)]))).map((r) => r.id))
  const groupes: Groupe[] = []
  for (const n of p.niveaux) {
    const c = classes[n.classe]
    if (!c) continue
    const caps: Capacite[] = []
    for (const a of c.aptitudes) {
      if (a.niveau > n.niveau || /^sous-classe-de-/.test(a.id) || a.id === 'faveur-epique' || a.id === 'amelioration-de-caracteristique') continue
      const o = a.options?.find((x) => x.id === options.get(a.id))
      caps.push({ id: a.id, nom: a.nom, option: o?.nom, niveau: a.niveau, texte: { famille: 'classes', cle: `${c.id}:${a.id}` },
        // Lot 6c (recette) : l'incantation est gérée par l'app, ne pas dire « à appliquer toi-même ».
        applique: [...(a.id === 'sorts' ? ['Gérés dans l’écran Sorts'] : []), ...phrases(p, a.effets), ...phrases(p, o?.effets)], ressource: ress.has(a.id) ? a.id : undefined })
    }
    groupes.push({ titre: `${c.nom} ${n.niveau}`, capacites: caps })
    const sc = n.sousClasse ? sousClasses[n.sousClasse] : undefined
    if (sc) groupes.push({ titre: sc.nom, capacites: sc.aptitudes.filter((a) => a.niveau <= n.niveau).map((a) => { const o = a.options?.find((x) => x.id === options.get(a.id)); return ({
      id: a.id, nom: a.nom, option: o?.nom, niveau: a.niveau, texte: { famille: 'classes', cle: `${sc.id}:${a.id}` }, applique: [...(/^sorts-du-/.test(a.id) && sc.sortsToujoursPrepares ? ['Toujours préparés, dans l’écran Sorts'] : []), ...phrases(p, a.effets), ...phrases(p, o?.effets)], ressource: ress.has(a.id) ? a.id : undefined,
    }) }) })
  }
  const e = especes[p.origine.espece]
  if (e) groupes.push({ titre: e.nom, capacites: e.traits.map((t) => {
    const o = t.options?.find((x) => x.id === options.get(t.id))
    const applique = [...phrases(p, t.effets), ...phrases(p, o?.effets)]
    if (t.id === 'vision-dans-le-noir' || (o && /vision/.test(JSON.stringify(o.effets)))) applique.unshift(`Vision dans le noir : ${formatMetres(visionDansLeNoir(p))}`)
    return { id: t.id, nom: t.nom, option: o?.nom, texte: { famille: 'origines' as const, cle: `${e.id}:${t.id}` }, applique: [...new Set(applique)], ressource: ress.has(t.id) ? t.id : undefined }
  }) })
  const ds = p.choix.filter((c) => c.type === 'don' && c.ref && dons[c.ref])
  if (ds.length) groupes.push({ titre: 'Dons', capacites: ds.map((c) => {
    const d = dons[c.ref!]
    const plus = p.choix.find((x) => x.type === 'caracteristique' && x.ref === d.id && x.niveau === c.niveau)?.refs ?? []
    return { id: `${d.id}-${c.niveau}`, nom: d.nom, niveau: c.niveau, texte: { famille: 'origines' as const, cle: `don:${d.id}` },
      applique: [...(plus.length ? [`+${plus.length > 1 && plus[0] === plus[1] ? 2 : 1} en ${[...new Set(plus)].map((x) => NOM_CARAC[x as keyof typeof NOM_CARAC]).join(' et ')}`] : []), ...phrases(p, d.effets)] }
  }) })
  // Maîtrises : un seul bloc, sans texte du SRD.
  const nomLangue = (id: string) => langues.find((l) => l.id === id)?.nom ?? id
  groupes.push({ titre: 'Maîtrises', capacites: [
    { id: 'm-armes', nom: 'Armes', applique: [maitrisesEquipement(p, 'armes').join(', ') || 'Aucune'] },
    { id: 'm-armures', nom: 'Armures', applique: [maitrisesEquipement(p, 'armures').join(', ') || 'Aucune'] },
    { id: 'm-sauvegardes', nom: 'Sauvegardes', applique: [sauvegardesMaitrisees(p).map((c) => NOM_CARAC[c]).join(', ')] },
    { id: 'm-outils', nom: 'Outils', applique: [maitrisesOutils(p).join(', ') || 'Aucun'] },
    { id: 'm-langues', nom: 'Langues', applique: [languesConnues(p).map(nomLangue).join(', ')] },
  ] })
  return groupes
}

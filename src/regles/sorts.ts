// RM13, RM14 : incantation, emplacements, préparation, sorts mineurs, sorts accordés ; Disciple de la Vie.
import { classes, colonne, sort as sortRef, sorts, sousClasses } from '../referentiel'
import type { Carac, Sort } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { maitriseDe, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { codeActif, effetsActifs, enMode, niveauDeClasse, valeurAjustee } from './effets'

// Lot 9 : les classes qui lancent des sorts, dans l'ordre où le personnage les a prises.
// La première garde les champs historiques (preparationOuverte, retraitsPrepares, sorts sans « classe »).
type NiveauClasse = Personnage['niveaux'][number]
export const classesLanceuses = (p: Personnage): NiveauClasse[] => p.niveaux.filter((n) => classes[n.classe]?.incantation)
const classeLanceur = (p: Personnage) => classesLanceuses(p)[0]
const lanceurDe = (p: Personnage, classe?: string) => (classe ? classesLanceuses(p).find((n) => n.classe === classe) : undefined) ?? classeLanceur(p)
export const estMulticlasseLanceur = (p: Personnage) => classesLanceuses(p).length > 1
// Lot 8b (RM55) : Magie de pacte de l'occultiste ; RM54 : grimoire du magicien.
const pacteDe = (p: Personnage) => classesLanceuses(p).find((n) => classes[n.classe].incantation!.pacte)
export const aPacte = (p: Personnage) => !!pacteDe(p)
export const aGrimoire = (p: Personnage) => classesLanceuses(p).some((n) => classes[n.classe].incantation!.grimoire)
export const CLE_PACTE = 'pacte'

// RM71 : table « Incantateur multiclassé » du SRD 5.2.1 (emplacements par niveau de lanceur).
const TABLE_MULTICLASSE: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
]
// Demi-lanceur (paladin, rôdeur) : sa table s'arrête aux sorts du 5e niveau.
const demiLanceur = (classe: string) => (classes[classe]?.progression[19].emplacements.length ?? 9) <= 5
const lanceursAEmplacements = (p: Personnage) => classesLanceuses(p).filter((n) => !classes[n.classe].incantation!.pacte)
// Niveau de lanceur : niveaux de barde, clerc, druide, ensorceleur, magicien + moitié (arrondie au supérieur) de paladin et rôdeur.
export const niveauLanceur = (p: Personnage) =>
  lanceursAEmplacements(p).reduce((t, n) => t + (demiLanceur(n.classe) ? Math.ceil(n.niveau / 2) : n.niveau), 0)
// Une seule classe à emplacements : sa propre table. Plusieurs : la table commune.
function tableEmplacements(p: Personnage): number[] {
  const ls = lanceursAEmplacements(p)
  if (ls.length === 0) return []
  if (ls.length === 1) return classes[ls[0].classe].progression[ls[0].niveau - 1].emplacements
  return TABLE_MULTICLASSE[Math.min(20, niveauLanceur(p)) - 1] ?? []
}

// RM70 : la classe d'un sort de classe. Sort de domaine : la classe de la sous-classe qui le donne.
// Sans classe notée (fiches d'avant le lot 9) : la première classe lanceuse.
export function classeDeLEntree(p: Personnage, s: Personnage['sorts'][number]): string | undefined {
  if (s.classe) return s.classe
  if (s.source === 'domaine') {
    const n = p.niveaux.find((x) => Object.values(sousClasses[x.sousClasse ?? '']?.sortsToujoursPrepares ?? {}).some((ids) => ids.includes(s.ref)))
    if (n) return n.classe
  }
  return classeLanceur(p)?.classe
}
export function classeDuSort(p: Personnage, ref: string): string | undefined {
  const s = p.sorts.find((x) => x.ref === ref && x.source !== 'don')
  return s ? classeDeLEntree(p, s) : undefined
}
// RM70 : ouverture de la préparation et remplacements faits, par classe.
export function etatPreparation(p: Personnage, classe: string): { ouverte: boolean; retraits: number } {
  if (classe === classeLanceur(p)?.classe) return { ouverte: !!p.preparationOuverte, retraits: p.retraitsPrepares ?? 0 }
  return p.preparationClasses?.[classe] ?? { ouverte: false, retraits: 0 }
}
export function avecEtatPreparation(p: Personnage, classe: string, e: { ouverte: boolean; retraits: number }): Personnage {
  if (classe === classeLanceur(p)?.classe) return { ...p, preparationOuverte: e.ouverte, retraitsPrepares: e.retraits }
  return { ...p, preparationClasses: { ...(p.preparationClasses ?? {}), [classe]: e } }
}
// Lancer un sort fige la préparation de toutes les classes ; « Le MJ l'autorise » la rouvre pour toutes.
export function fixerPreparations(p: Personnage, ouverte: boolean): Personnage {
  let q = p
  for (const n of classesLanceuses(p)) q = avecEtatPreparation(q, n.classe, ouverte ? { ouverte: true, retraits: 0 } : { ...etatPreparation(q, n.classe), ouverte: false })
  return classesLanceuses(p).length ? q : { ...p, preparationOuverte: ouverte, ...(ouverte ? { retraitsPrepares: 0 } : {}) }
}
// Repos long (RM53) ou nouveau niveau : rouvre la préparation des classes concernées.
export function rouvrirPreparation(p: Personnage, quand: 'repos-long' | 'niveau', classe?: string): Personnage {
  let q = p
  for (const n of classesLanceuses(p)) {
    const unNiveau = modePreparation(classes[n.classe]) === 'un-niveau'
    if (quand === 'repos-long' ? !unNiveau : unNiveau && n.classe === classe) q = avecEtatPreparation(q, n.classe, { ouverte: true, retraits: 0 })
  }
  return q
}
// Le plus haut niveau de sort que la classe peut lancer avec ses emplacements.
export function niveauSortMax(classe: string, niveau: number): number {
  const c = classes[classe]
  if (!c?.incantation) return 0
  return c.incantation.pacte ? colonne(classe, niveau, 'niveau-pacte') : c.progression[niveau - 1].emplacements.length
}
export const estLanceur = (p: Personnage) => !!classeLanceur(p)

// DD et attaque de sort. Pour un personnage qui ne lance pas de sorts, `lanceur` vaut false et le reste n'a pas de sens.
// Lot 9 (RM70) : en multiclassage, chaque classe a sa caractéristique (par défaut : la première classe lanceuse).
export function incantation(p: Personnage, classe?: string): { lanceur: boolean; carac: Carac; mod: number; dd: number; attaque: number } {
  const n = lanceurDe(p, classe)
  const carac = n ? classes[n.classe].incantation!.caracteristique : 'sag'
  const mod = modificateur(valeurs(p)[carac])
  const pb = maitriseDe(p)
  // Lot 8b : Sorcellerie innée active, DD des sorts +1.
  const inne = enMode(p, 'sorcellerie-innee') && codeActif(p, 'sorcellerie-innee') ? 1 : 0
  return { lanceur: !!n, carac, mod, dd: valeurAjustee(p, 'dd-sorts', 8 + mod + pb + inne), attaque: valeurAjustee(p, 'attaque-sorts', mod + pb) }
}

// Nombre de sorts mineurs connus : colonne de la table, +1 avec Thaumaturge (clerc). Lot 9 : toutes les classes lanceuses.
export function sortsMineursMax(p: Personnage, classe?: string): number {
  const ns = classe ? classesLanceuses(p).filter((n) => n.classe === classe) : classesLanceuses(p)
  const plus = effetsActifs(p).filter((x) => x.effet.type === 'special' && x.effet.code === 'sort-mineur-en-plus')
  return ns.reduce((t, n) => t + colonne(n.classe, n.niveau, 'sorts-mineurs') + (plus.some((x) => (x.source.classe ?? n.classe) === n.classe) ? 1 : 0), 0)
}

// Un sort donné par une aptitude arrive selon le niveau de SA classe ; par un trait ou un don, selon le niveau total.
const sortArrive = (p: Personnage, niveau: number | undefined, source: { niveau?: number }) => (source.niveau ?? niveauTotal(p)) >= (niveau ?? 1)

// Sorts toujours préparés accordés par la sous-classe (selon le niveau de classe) et par les traits ou dons.
export function sortsAccordes(p: Personnage): { ref: string; source: string; gratuit?: string }[] {
  const res: { ref: string; source: string; gratuit?: string }[] = []
  for (const n of p.niveaux) {
    const sc = n.sousClasse ? sousClasses[n.sousClasse] : undefined
    for (const [niv, ids] of Object.entries(sc?.sortsToujoursPrepares ?? {})) if (n.niveau >= Number(niv)) for (const ref of ids) res.push({ ref, source: sc!.id })
  }
  for (const { effet: e, source } of effetsActifs(p))
    if (e.type === 'sort' && sortArrive(p, e.niveau, source)) res.push({ ref: e.sort, source: source.id, ...(e.gratuit ? { gratuit: e.gratuit } : {}) })
  return res
}

// Emplacements par niveau de sort : total d'après la table de classe, restants = total − dépensés.
// Lot 8b : pacte = tous au même niveau (les niveaux plus bas sont vides), rendus au repos court ;
// les emplacements créés avec des points de sorcellerie s'ajoutent au total.
export type Emplacement = { niveau: number; total: number; restants: number; pacte?: boolean }
// Lot 9 (RM71) : un occultiste multiclassé a ses emplacements de pacte EN PLUS de ceux de la table (ligne à part, en dernier).
export function emplacements(p: Personnage): Emplacement[] {
  const n = pacteDe(p)
  const pacte = n ? (() => {
    const niv = colonne(n.classe, n.niveau, 'niveau-pacte'), total = colonne(n.classe, n.niveau, 'emplacements-pacte')
    return { niveau: niv, total, restants: Math.max(0, total - (p.emplacementsDepenses[CLE_PACTE] ?? 0)), pacte: true }
  })() : null
  const table = tableEmplacements(p)
  const crees = p.emplacementsCrees ?? {}
  if (pacte && !lanceursAEmplacements(p).length && !Object.values(crees).some((x) => x > 0))
    return Array.from({ length: pacte.niveau }, (_, i) => (i + 1 === pacte.niveau ? pacte : { niveau: i + 1, total: 0, restants: 0 }))
  const max = Math.max(table.length, ...Object.keys(crees).map(Number).filter((k) => crees[k] > 0))
  const standard = Array.from({ length: max }, (_, i) => {
    const total = (table[i] ?? 0) + (crees[String(i + 1)] ?? 0)
    return { niveau: i + 1, total, restants: Math.max(0, total - (p.emplacementsDepenses[String(i + 1)] ?? 0)) }
  })
  return pacte ? [...standard, pacte] : standard
}
// Pour un résumé : « 4 · 3 · 2 », ou « 3 du 5e niveau (pacte) », ou les deux.
export function texteEmplacements(p: Personnage): string {
  const e = emplacements(p)
  const pacte = e.find((x) => x.pacte)
  const std = e.filter((x) => !x.pacte && x.total > 0).map((x) => x.total).join(' · ')
  const tp = pacte ? `${pacte.total} du ${pacte.niveau}${pacte.niveau === 1 ? 'er' : 'e'} niveau (pacte)` : ''
  return [std, tp].filter(Boolean).join(' + ') || e.map((x) => x.total).join(' · ')
}
const cleEmplacement = (e: Emplacement) => (e.pacte ? CLE_PACTE : String(e.niveau))
// Un niveau, et pour un multiclassé occultiste, l'emplacement de pacte ou l'autre (les emplacements de la table d'abord).
const trouverEmplacement = (p: Personnage, niveau: number, pacte?: boolean) => {
  const e = emplacements(p).filter((x) => x.niveau === niveau)
  return pacte === undefined ? e.find((x) => x.restants > 0) ?? e[0] : e.find((x) => !!x.pacte === pacte) ?? e[0]
}

export function depenserEmplacement(p: Personnage, niveau: number, pacte?: boolean): Personnage['emplacementsDepenses'] | null {
  const e = trouverEmplacement(p, niveau, pacte)
  if (!e || e.restants === 0) return null
  const k = cleEmplacement(e)
  return { ...p.emplacementsDepenses, [k]: (p.emplacementsDepenses[k] ?? 0) + 1 }
}
// Rendre des emplacements dépensés d'un niveau (Restauration magique, Rouerie magique).
export function rendreEmplacements(p: Personnage, niveau: number, nombre: number, pacte?: boolean): Personnage {
  const e = trouverEmplacement(p, niveau, pacte)
  if (!e) return p
  const k = cleEmplacement(e)
  return { ...p, emplacementsDepenses: { ...p.emplacementsDepenses, [k]: Math.max(0, (p.emplacementsDepenses[k] ?? 0) - nombre) } }
}

// RM14 : les sorts « toujours préparés » (domaine, don) ne comptent pas dans la limite.
// Lot 9 (RM70) : compté par classe (par défaut la première classe lanceuse, qui garde aussi les sorts de don).
export function preparation(p: Personnage, classe?: string) {
  const n = lanceurDe(p, classe)
  const cl = n?.classe
  const limite = n ? colonne(n.classe, n.niveau, 'sorts-prepares') : 0
  const premiere = cl === classeLanceur(p)?.classe
  const deLaClasse = (s: Personnage['sorts'][number]) => (s.source === 'don' ? premiere : classeDeLEntree(p, s) === cl)
  // Un sort préparé qui est aussi toujours préparé (ex. choisi deux fois : classe et Initié à la magie,
  // ou donné aussi par le terrain du druide) ne coûte rien.
  const toujoursRefs = new Set([...p.sorts.filter((s) => s.toujours).map((s) => s.ref), ...sortsAccordes(p).map((s) => s.ref)])
  const prepares = p.sorts.filter((s) => deLaClasse(s) && s.prepare && !s.toujours && !toujoursRefs.has(s.ref) && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  // Sorts de niveau 1+ toujours préparés (domaine, don) : hors limite, mais comptés dans l'affichage.
  const toujours = p.sorts.filter((s) => deLaClasse(s) && s.toujours && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  return { classe: cl, limite, prepares, depassement: prepares > limite, toujours, affiche: `${prepares + toujours}/${limite + toujours}` }
}
// Lot 9 : une ligne par classe lanceuse (« Clerc 7/7 · Paladin 2/2 »).
export const preparations = (p: Personnage) => classesLanceuses(p).map((n) => ({ ...preparation(p, n.classe), nom: classes[n.classe].nom }))

// Dés d'un sort mineur selon le niveau du personnage (5, 11, 17).
export function desMineur(de: string, niveau: number): string {
  const [n, f] = de.split('d').map(Number)
  const palier = 1 + [5, 11, 17].filter((x) => niveau >= x).length
  return `${n * palier}d${f}`
}

// Dés en plus par niveau d'emplacement, lus dans « Emplacement de niveau supérieur ».
export function desNiveauSuperieur(s: Sort): string | null {
  return s.calcul.parNiveau ?? null
}

function ajouterDes(de: string, plus: string | null, fois: number): string {
  if (!plus || fois <= 0) return de
  const [n, f] = de.split('d').map(Number)
  const [n2, f2] = plus.split('d').map(Number)
  return f === f2 ? `${n + n2 * fois}d${f}` : `${de} + ${n2 * fois}d${f2}`
}

export const aDiscipleDeLaVie = (p: Personnage) => codeActif(p, 'disciple-de-la-vie')

export type Cout = 'action' | 'bonus' | 'reaction' | 'autre'
export function cout(incantationTexte: string): Cout {
  if (/^action Bonus/i.test(incantationTexte)) return 'bonus'
  if (/^action/i.test(incantationTexte)) return 'action'
  if (/^réaction/i.test(incantationTexte)) return 'reaction'
  return 'autre'
}

// rayons : Décharge occulte, un jet d'attaque et des dégâts par rayon.
export type EffetSort = { degats?: string; typeDegats?: string; soins?: string; rayons?: number }
const DECHARGE = 'decharge-occulte'

// Dés et bonus d'un sort au niveau d'emplacement choisi (RM16 : Disciple de la Vie ajoute 2 + niveau d'emplacement).
export function effetSort(p: Personnage, s: Sort, niveauEmplacement = s.niveau): EffetSort {
  const { mod } = incantationPour(p, s.id)
  const ecart = niveauEmplacement - s.niveau
  const res: EffetSort = {}
  const fmt = (de: string, bonus: number) => (bonus ? `${de} + ${bonus}` : de)
  const d = s.calcul.degats
  if (d) {
    // Lot 8b : Décharge occulte lance plusieurs rayons (1d10 chacun) au lieu d'ajouter des dés.
    const rayons = s.id === DECHARGE ? Number(desMineur('1d1', niveauTotal(p)).split('d')[0]) : 0
    const de = rayons ? d.de : s.niveau === 0 ? desMineur(d.de, niveauTotal(p)) : ajouterDes(d.de, desNiveauSuperieur(s), ecart)
    // Impacts bénis, option Incantation puissante : + modificateur de Sagesse aux sorts mineurs de Clerc.
    const puissante = s.niveau === 0 && s.classes.includes('Clerc') && codeActif(p, 'incantation-puissante') ? modificateur(valeurs(p).sag) : 0
    // Lot 8b : Évocation améliorée (+ Intelligence aux sorts d'Évocation de Magicien), Décharge déchirante (+ Charisme).
    const evocation = s.ecole === 'Évocation' && s.classes.includes('Magicien') && codeActif(p, 'evocation-amelioree') ? modificateur(valeurs(p).int) : 0
    const dechirante = s.id === DECHARGE && codeActif(p, 'decharge-dechirante') ? modificateur(valeurs(p).cha) : 0
    res.degats = fmt(de, (d.modificateur ? mod : 0) + puissante + evocation + dechirante)
    res.typeDegats = d.type
    if (rayons > 1) res.rayons = rayons
  }
  const so = s.calcul.soins
  if (so) {
    const de = ajouterDes(so.de, desNiveauSuperieur(s), ecart)
    const disciple = aDiscipleDeLaVie(p) && niveauEmplacement > 0 ? 2 + niveauEmplacement : 0
    res.soins = fmt(de, (so.modificateur ? mod : 0) + disciple)
  }
  return res
}

// `mj` : l'app propose « Le MJ l'autorise : changer quand même ».
export type ResultatPreparation = { ok: true; perso: Personnage } | { ok: false; raison: string; mj?: boolean }

// RM53 : comment une classe change ses sorts préparés (SRD 5.2.1).
export type ModePreparation = 'repos-long' | 'un-repos-long' | 'un-niveau'
export const modePreparation = (c: { incantation?: { preparation: string } } | undefined): ModePreparation =>
  (['un-repos-long', 'un-niveau'].includes(c?.incantation?.preparation ?? '') ? c!.incantation!.preparation : 'repos-long') as ModePreparation

// RM14, RM53 : préparer ou retirer un sort de classe, dans la limite de la table.
// Clerc, druide : tout change après un repos long. Paladin, rôdeur : un sort par repos long. Barde : un sort par niveau.
// Lot 9 (RM70) : `classe` = la classe pour laquelle on prépare (sort présent dans deux listes) ; par défaut,
// la classe du sort déjà préparé, sinon une classe dont la liste le contient et qui a encore de la place.
export function classesPossibles(p: Personnage, id: string): string[] {
  return sortsParClasse(p).filter((x) => x.sorts.some((s) => s.id === id)).map((x) => x.classe)
}
export function basculerPreparation(p: Personnage, id: string, classeVoulue?: string): ResultatPreparation {
  const s = sortRef(id)
  if (!s || s.niveau === 0) return { ok: false, raison: 'Les sorts mineurs sont toujours prêts.' }
  const existant = p.sorts.find((x) => x.ref === id && x.source !== 'don') ?? p.sorts.find((x) => x.ref === id)
  if (existant?.toujours) return { ok: false, raison: 'Ce sort est toujours préparé : il vient de ta sous-classe ou d’un don.' }
  const possibles = classesPossibles(p, id)
  const classe = existant?.prepare ? classeDeLEntree(p, existant)!
    : classeVoulue ?? possibles.find((c) => { const x = preparation(p, c); return x.prepares < x.limite }) ?? possibles[0] ?? classeLanceur(p)?.classe ?? ''
  const mode = modePreparation(classes[classe])
  const quand = mode === 'un-niveau' ? 'au prochain niveau' : 'après ton prochain repos long'
  // RM54 : le magicien prépare seulement des sorts de son grimoire.
  if (classes[classe]?.incantation?.grimoire && !existant?.prepare && !(p.grimoire ?? []).includes(id)) return { ok: false, raison: 'Ce sort n’est pas dans ton grimoire : ajoute-le d’abord.' }
  const etat = etatPreparation(p, classe)
  const nom = estMulticlasseLanceur(p) ? ` de ${classes[classe]?.nom ?? classe}` : ''
  if (!etat.ouverte) return { ok: false, raison: `Tu pourras changer tes sorts préparés${nom} ${quand}.`, mj: true }
  if (existant?.prepare) {
    if (mode !== 'repos-long' && etat.retraits >= 1)
      return { ok: false, raison: `Tu as déjà remplacé un sort${nom} : le prochain changement, ce sera ${quand}.`, mj: true }
    return { ok: true, perso: avecEtatPreparation({ ...p, sorts: p.sorts.filter((x) => x !== existant) }, classe, { ...etat, retraits: etat.retraits + 1 }) }
  }
  const { limite, prepares } = preparation(p, classe)
  if (prepares >= limite) return { ok: false, raison: `Tu as déjà ${prepares} sorts préparés${nom} sur ${limite} : retires-en un d’abord.` }
  const premiere = classe === classeLanceur(p)?.classe
  return { ok: true, perso: { ...p, sorts: [...p.sorts.filter((x) => !(x.ref === id && x.source !== 'don')), { ref: id, prepare: true, source: 'classe', toujours: false, ...(premiere ? {} : { classe }) }] } }
}

export const estPrepare = (p: Personnage, id: string) => p.sorts.some((x) => x.ref === id && x.prepare)

// Sorts de la liste de chaque classe lanceuse, jusqu'au plus haut niveau que CETTE classe peut lancer (RM70).
export function sortsParClasse(p: Personnage): { classe: string; sorts: Sort[] }[] {
  return classesLanceuses(p).map((n) => {
    // Lot 8a : Secrets magiques (barde 10) ouvre les listes du Clerc, du Druide et du Magicien.
    const listes = n.classe === 'barde' && codeActif(p, 'secrets-magiques') ? [classes[n.classe].nom, 'Clerc', 'Druide', 'Magicien'] : [classes[n.classe].nom]
    const max = niveauSortMax(n.classe, n.niveau)
    // RM54 : le magicien ne voit que son grimoire.
    if (classes[n.classe].incantation!.grimoire) { const g = new Set(p.grimoire ?? []); return { classe: n.classe, sorts: sorts.filter((s) => g.has(s.id) && s.niveau >= 1 && s.niveau <= max) } }
    return { classe: n.classe, sorts: sorts.filter((s) => s.classes.some((c) => listes.includes(c)) && s.niveau >= 1 && s.niveau <= max) }
  })
}
// Sorts de la liste de classe accessibles : jusqu'au plus haut niveau d'emplacement (toutes classes réunies).
export function sortsDeClasse(p: Personnage): Sort[] {
  const vus = new Set<string>()
  return sortsParClasse(p).flatMap((x) => x.sorts).filter((s) => !vus.has(s.id) && !!vus.add(s.id))
}

// RM54 : sorts de magicien qu'on peut ajouter au grimoire (sort trouvé, montée de niveau) : niveau 1 à max, pas déjà dedans.
export function sortsPourGrimoire(p: Personnage, niveauMax?: number): Sort[] {
  const n = classesLanceuses(p).find((x) => classes[x.classe].incantation!.grimoire)
  if (!n) return []
  const max = niveauMax ?? niveauSortMax(n.classe, n.niveau)
  const g = new Set(p.grimoire ?? [])
  return sorts.filter((s) => s.classes.includes(classes[n.classe].nom) && s.niveau >= 1 && s.niveau <= max && !g.has(s.id))
}
export const ajouterAuGrimoire = (p: Personnage, ids: string[]): Personnage => ({ ...p, grimoire: [...new Set([...(p.grimoire ?? []), ...ids])] })
export const retirerDuGrimoire = (p: Personnage, id: string): Personnage =>
  ({ ...p, grimoire: (p.grimoire ?? []).filter((x) => x !== id), sorts: p.sorts.filter((s) => s.ref !== id || s.toujours) })

// ---------- Sorts d'origine : traits d'espèce (lignage, héritage) et don Initié à la magie ----------
// Visibles dans Sorts même pour un personnage qui ne lance pas de sorts. Chaque trait ou don a sa propre
// caractéristique d'incantation (Int, Sag ou Cha), choisie dans la feuille d'un de ses sorts (retour JeanPhi
// du 2026-12-15) : choix { type 'option', source 'incantation-origine:<trait ou don>' }.
// aVolonte : lancé sans emplacement autant qu'on veut (manifestations occultes).
export type SortOrigine = { ref: string; cle: string; nomSource: string; gratuit: boolean; aVolonte?: boolean }
export const CARACS_ORIGINE: Carac[] = ['int', 'sag', 'cha']
const INITIE = 'initie-a-la-magie'
export const ARCANUM = 'arcanum-'
// Lot 8b : niveaux d'arcanum déjà ouverts (occultiste 11 → 6, 13 → 7, 15 → 8, 17 → 9).
export const niveauxArcanum = (niveauOccultiste: number) => [[11, 6], [13, 7], [15, 8], [17, 9]].filter(([n]) => niveauOccultiste >= n).map(([, s]) => s)
export const arcanumsChoisis = (p: Personnage) => Object.fromEntries(p.choix.filter((c) => c.type === 'option' && c.source.startsWith(ARCANUM)).map((c) => [Number(c.source.slice(ARCANUM.length)), c.ref!]))
export const niveauOccultiste = (p: Personnage) => niveauDeClasse(p, 'occultiste')

export function sortsDOrigine(p: Personnage): SortOrigine[] {
  const res: SortOrigine[] = []
  for (const { effet: e, source } of effetsActifs(p))
    if (e.type === 'sort' && sortArrive(p, e.niveau, source) && !res.some((x) => x.ref === e.sort))
      res.push({ ref: e.sort, cle: source.id, nomSource: source.nom.split(' : ').pop()!, gratuit: !!e.gratuit && (sortRef(e.sort)?.niveau ?? 0) > 0, ...(e.gratuit === 'a-volonte' ? { aVolonte: true } : {}) })
  // Lot 8b : Arcanum mystique (occultiste 11, 13, 15, 17) : un sort de niveau 6 à 9 choisi, gratuit 1 fois par repos long.
  for (const c of p.choix) if (c.type === 'option' && c.source.startsWith(ARCANUM) && c.ref && !res.some((x) => x.ref === c.ref))
    res.push({ ref: c.ref, cle: 'arcanum-mystique', nomSource: 'Arcanum mystique', gratuit: true })
  for (const s of p.sorts) if (s.source === 'don' && !res.some((x) => x.ref === s.ref))
    res.push({ ref: s.ref, cle: INITIE, nomSource: 'Initié à la magie', gratuit: (sortRef(s.ref)?.niveau ?? 0) > 0 })
  return res
}

const sourceChoix = (cle: string) => `incantation-origine:${cle}`
// Lot 7b : une aptitude de classe ou de sous-classe peut fixer sa caractéristique (« Sagesse ») : pas de choix.
export function caracOrigineFixee(p: Personnage, cle: string): Carac | undefined {
  return p.niveaux.flatMap((n) => [...(classes[n.classe]?.aptitudes ?? []), ...(n.sousClasse ? sousClasses[n.sousClasse]?.aptitudes ?? [] : [])])
    .find((a) => a.id === cle && a.caracteristiqueIncantation?.length === 1)?.caracteristiqueIncantation?.[0]
}
export function caracOrigine(p: Personnage, cle: string): Carac {
  const lu = (src: string) => p.choix.find((c) => c.type === 'option' && c.source === src)?.ref as Carac | undefined
  const fixe = caracOrigineFixee(p, cle)
  if (fixe) return fixe
  const choisie = lu(sourceChoix(cle)) ?? lu('incantation-origine')
  if (choisie && CARACS_ORIGINE.includes(choisie)) return choisie
  const n = classeLanceur(p)
  const deClasse = n ? classes[n.classe].incantation!.caracteristique : null
  if (deClasse && CARACS_ORIGINE.includes(deClasse)) return deClasse
  const v = valeurs(p)
  return CARACS_ORIGINE.reduce((a, b) => (v[b] > v[a] ? b : a))
}

export function choisirCaracOrigine(p: Personnage, cle: string, carac: Carac): Personnage {
  const src = sourceChoix(cle)
  return { ...p, choix: [...p.choix.filter((c) => !(c.type === 'option' && c.source === src)), { niveau: 0, type: 'option', source: src, ref: carac }] }
}

export function incantationOrigine(p: Personnage, cle: string): { carac: Carac; mod: number; dd: number; attaque: number } {
  const carac = caracOrigine(p, cle)
  const mod = modificateur(valeurs(p)[carac])
  const pb = maitriseDe(p)
  return { carac, mod, dd: 8 + mod + pb, attaque: mod + pb }
}

// Un sort de classe (ou de domaine) utilise l'incantation de SA classe (RM70) ; un sort d'origine, celle de son trait ou don.
export function incantationPour(p: Personnage, ref: string) {
  const deClasse = p.sorts.some((s) => s.ref === ref && s.source !== 'don')
  const o = sortsDOrigine(p).find((x) => x.ref === ref)
  return !deClasse && o ? incantationOrigine(p, o.cle) : incantation(p, classeDuSort(p, ref))
}

// Lancer gratuit 1 fois par repos long : Initié → sortGratuitUtilise ; trait d'espèce → ressources[gratuit:ref] (vidé au repos long).
export const cleGratuit = (ref: string) => `gratuit:${ref}`
export function gratuitDisponible(p: Personnage, ref: string): boolean {
  const o = sortsDOrigine(p).find((x) => x.ref === ref)
  if (o?.aVolonte) return true
  if (!o?.gratuit) return false
  return o.cle === INITIE ? !p.sortGratuitUtilise : !p.ressources[cleGratuit(ref)]
}
export function utiliserGratuit(p: Personnage, ref: string): Personnage {
  const o = sortsDOrigine(p).find((x) => x.ref === ref)
  if (o?.aVolonte) return p
  return o?.cle === INITIE ? { ...p, sortGratuitUtilise: true } : { ...p, ressources: { ...p.ressources, [cleGratuit(ref)]: 1 } }
}

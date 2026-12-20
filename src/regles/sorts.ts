// RM13, RM14 : incantation, emplacements, préparation, sorts mineurs, sorts accordés ; Disciple de la Vie.
import { classes, colonne, sort as sortRef, sorts, sousClasses } from '../referentiel'
import type { Carac, Sort } from '../referentiel/schemas'
import type { Personnage } from '../donnees/personnage'
import { maitriseDe, modificateur, niveauTotal, valeurs } from './caracteristiques'
import { codeActif, effetsActifs, enMode, niveauDeClasse, valeurAjustee } from './effets'

// La classe qui lance les sorts : la première qui a une incantation (le multiclassage viendra au lot 9).
const classeLanceur = (p: Personnage) => p.niveaux.find((n) => classes[n.classe]?.incantation)
const progression = (p: Personnage) => {
  const n = classeLanceur(p)
  return n ? classes[n.classe].progression[n.niveau - 1] : null
}
// Lot 8b (RM55) : Magie de pacte de l'occultiste ; RM54 : grimoire du magicien.
export const aPacte = (p: Personnage) => !!classes[classeLanceur(p)?.classe ?? '']?.incantation?.pacte
export const aGrimoire = (p: Personnage) => !!classes[classeLanceur(p)?.classe ?? '']?.incantation?.grimoire
export const CLE_PACTE = 'pacte'
// Le plus haut niveau de sort que la classe peut lancer avec ses emplacements.
export function niveauSortMax(classe: string, niveau: number): number {
  const c = classes[classe]
  if (!c?.incantation) return 0
  return c.incantation.pacte ? colonne(classe, niveau, 'niveau-pacte') : c.progression[niveau - 1].emplacements.length
}
const preparesMax = (p: Personnage) => { const n = classeLanceur(p); return n ? colonne(n.classe, n.niveau, 'sorts-prepares') : 0 }

export const estLanceur = (p: Personnage) => !!classeLanceur(p)

// DD et attaque de sort. Pour un personnage qui ne lance pas de sorts, `lanceur` vaut false et le reste n'a pas de sens.
export function incantation(p: Personnage): { lanceur: boolean; carac: Carac; mod: number; dd: number; attaque: number } {
  const n = classeLanceur(p)
  const carac = n ? classes[n.classe].incantation!.caracteristique : 'sag'
  const mod = modificateur(valeurs(p)[carac])
  const pb = maitriseDe(p)
  // Lot 8b : Sorcellerie innée active, DD des sorts +1.
  const inne = enMode(p, 'sorcellerie-innee') && codeActif(p, 'sorcellerie-innee') ? 1 : 0
  return { lanceur: !!n, carac, mod, dd: valeurAjustee(p, 'dd-sorts', 8 + mod + pb + inne), attaque: valeurAjustee(p, 'attaque-sorts', mod + pb) }
}

// Nombre de sorts mineurs connus : colonne de la table, +1 avec Thaumaturge.
export function sortsMineursMax(p: Personnage): number {
  const n = classeLanceur(p)
  return n ? colonne(n.classe, n.niveau, 'sorts-mineurs') + (codeActif(p, 'sort-mineur-en-plus') ? 1 : 0) : 0
}

// Sorts toujours préparés accordés par la sous-classe (selon le niveau de classe) et par les traits ou dons.
export function sortsAccordes(p: Personnage): { ref: string; source: string; gratuit?: string }[] {
  const res: { ref: string; source: string; gratuit?: string }[] = []
  for (const n of p.niveaux) {
    const sc = n.sousClasse ? sousClasses[n.sousClasse] : undefined
    for (const [niv, ids] of Object.entries(sc?.sortsToujoursPrepares ?? {})) if (n.niveau >= Number(niv)) for (const ref of ids) res.push({ ref, source: sc!.id })
  }
  const total = niveauTotal(p)
  for (const { effet: e, source } of effetsActifs(p))
    if (e.type === 'sort' && total >= (e.niveau ?? 1)) res.push({ ref: e.sort, source: source.id, ...(e.gratuit ? { gratuit: e.gratuit } : {}) })
  return res
}

// Emplacements par niveau de sort : total d'après la table de classe, restants = total − dépensés.
// Lot 8b : pacte = tous au même niveau (les niveaux plus bas sont vides), rendus au repos court ;
// les emplacements créés avec des points de sorcellerie s'ajoutent au total.
export type Emplacement = { niveau: number; total: number; restants: number; pacte?: boolean }
export function emplacements(p: Personnage): Emplacement[] {
  const n = classeLanceur(p)
  if (n && aPacte(p)) {
    const niv = colonne(n.classe, n.niveau, 'niveau-pacte'), total = colonne(n.classe, n.niveau, 'emplacements-pacte')
    return Array.from({ length: niv }, (_, i) => (i + 1 === niv
      ? { niveau: niv, total, restants: Math.max(0, total - (p.emplacementsDepenses[CLE_PACTE] ?? 0)), pacte: true }
      : { niveau: i + 1, total: 0, restants: 0 }))
  }
  const table = progression(p)?.emplacements ?? []
  const crees = p.emplacementsCrees ?? {}
  const max = Math.max(table.length, ...Object.keys(crees).map(Number).filter((k) => crees[k] > 0))
  return Array.from({ length: max }, (_, i) => {
    const total = (table[i] ?? 0) + (crees[String(i + 1)] ?? 0)
    return { niveau: i + 1, total, restants: Math.max(0, total - (p.emplacementsDepenses[String(i + 1)] ?? 0)) }
  })
}
// Pour un résumé : « 4 · 3 · 2 », ou « 3 du 5e niveau (pacte) ».
export function texteEmplacements(p: Personnage): string {
  const e = emplacements(p)
  const pacte = e.find((x) => x.pacte)
  return pacte ? `${pacte.total} du ${pacte.niveau}${pacte.niveau === 1 ? 'er' : 'e'} niveau (pacte)` : e.map((x) => x.total).join(' · ')
}
const cleEmplacement = (e: Emplacement) => (e.pacte ? CLE_PACTE : String(e.niveau))

export function depenserEmplacement(p: Personnage, niveau: number): Personnage['emplacementsDepenses'] | null {
  const e = emplacements(p).find((x) => x.niveau === niveau)
  if (!e || e.restants === 0) return null
  const k = cleEmplacement(e)
  return { ...p.emplacementsDepenses, [k]: (p.emplacementsDepenses[k] ?? 0) + 1 }
}
// Rendre des emplacements dépensés d'un niveau (Restauration magique, Rouerie magique).
export function rendreEmplacements(p: Personnage, niveau: number, nombre: number): Personnage {
  const e = emplacements(p).find((x) => x.niveau === niveau)
  if (!e) return p
  const k = cleEmplacement(e)
  return { ...p, emplacementsDepenses: { ...p.emplacementsDepenses, [k]: Math.max(0, (p.emplacementsDepenses[k] ?? 0) - nombre) } }
}

// RM14 : les sorts « toujours préparés » (domaine, don) ne comptent pas dans la limite.
export function preparation(p: Personnage) {
  const limite = preparesMax(p)
  // Un sort préparé qui est aussi toujours préparé (ex. choisi deux fois : classe et Initié à la magie) ne coûte rien.
  const toujoursRefs = new Set(p.sorts.filter((s) => s.toujours).map((s) => s.ref))
  const prepares = p.sorts.filter((s) => s.prepare && !s.toujours && !toujoursRefs.has(s.ref) && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  // Sorts de niveau 1+ toujours préparés (domaine, don) : hors limite, mais comptés dans l'affichage.
  const toujours = p.sorts.filter((s) => s.toujours && (sortRef(s.ref)?.niveau ?? 0) > 0).length
  return { limite, prepares, depassement: prepares > limite, toujours, affiche: `${prepares + toujours}/${limite + toujours}` }
}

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
  const { mod } = incantation(p)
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
export function basculerPreparation(p: Personnage, id: string): ResultatPreparation {
  const s = sortRef(id)
  if (!s || s.niveau === 0) return { ok: false, raison: 'Les sorts mineurs sont toujours prêts.' }
  const existant = p.sorts.find((x) => x.ref === id)
  if (existant?.toujours) return { ok: false, raison: 'Ce sort est toujours préparé : il vient de ta sous-classe ou d’un don.' }
  const mode = modePreparation(classes[classeLanceur(p)?.classe ?? ''])
  const quand = mode === 'un-niveau' ? 'au prochain niveau' : 'après ton prochain repos long'
  // RM54 : le magicien prépare seulement des sorts de son grimoire.
  if (aGrimoire(p) && !existant?.prepare && !(p.grimoire ?? []).includes(id)) return { ok: false, raison: 'Ce sort n’est pas dans ton grimoire : ajoute-le d’abord.' }
  if (!p.preparationOuverte) return { ok: false, raison: `Tu pourras changer tes sorts préparés ${quand}.`, mj: true }
  if (existant?.prepare) {
    if (mode !== 'repos-long' && (p.retraitsPrepares ?? 0) >= 1)
      return { ok: false, raison: `Tu as déjà remplacé un sort : le prochain changement, ce sera ${quand}.`, mj: true }
    return { ok: true, perso: { ...p, sorts: p.sorts.filter((x) => x.ref !== id), retraitsPrepares: (p.retraitsPrepares ?? 0) + 1 } }
  }
  const { limite, prepares } = preparation(p)
  if (prepares >= limite) return { ok: false, raison: `Tu as déjà ${prepares} sorts préparés sur ${limite} : retires-en un d’abord.` }
  return { ok: true, perso: { ...p, sorts: [...p.sorts.filter((x) => x.ref !== id), { ref: id, prepare: true, source: 'classe', toujours: false }] } }
}

export const estPrepare = (p: Personnage, id: string) => p.sorts.some((x) => x.ref === id && x.prepare)

// Sorts de la liste de classe accessibles : jusqu'au plus haut niveau d'emplacement.
export function sortsDeClasse(p: Personnage): Sort[] {
  const n = classeLanceur(p)
  if (!n) return []
  // Lot 8a : Secrets magiques (barde 10) ouvre les listes du Clerc, du Druide et du Magicien.
  const listes = codeActif(p, 'secrets-magiques') ? [classes[n.classe].nom, 'Clerc', 'Druide', 'Magicien'] : [classes[n.classe].nom]
  const max = niveauSortMax(n.classe, n.niveau)
  // RM54 : le magicien ne voit que son grimoire (plus les sorts préparés venus d'ailleurs, s'il y en a).
  if (aGrimoire(p)) { const g = new Set(p.grimoire ?? []); return sorts.filter((s) => g.has(s.id) && s.niveau >= 1 && s.niveau <= max) }
  return sorts.filter((s) => s.classes.some((c) => listes.includes(c)) && s.niveau >= 1 && s.niveau <= max)
}

// RM54 : sorts de magicien qu'on peut ajouter au grimoire (sort trouvé, montée de niveau) : niveau 1 à max, pas déjà dedans.
export function sortsPourGrimoire(p: Personnage, niveauMax?: number): Sort[] {
  const n = classeLanceur(p)
  if (!n || !aGrimoire(p)) return []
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
  const total = niveauTotal(p)
  for (const { effet: e, source } of effetsActifs(p))
    if (e.type === 'sort' && total >= (e.niveau ?? 1) && !res.some((x) => x.ref === e.sort))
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

// Un sort de classe (ou de domaine) utilise l'incantation de la classe ; un sort d'origine, celle de son trait ou don.
export function incantationPour(p: Personnage, ref: string) {
  const deClasse = p.sorts.some((s) => s.ref === ref && s.source !== 'don')
  const o = sortsDOrigine(p).find((x) => x.ref === ref)
  return !deClasse && o ? incantationOrigine(p, o.cle) : incantation(p)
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

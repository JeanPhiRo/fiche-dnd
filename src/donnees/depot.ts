// Accès aux données : le seul endroit qui lit et écrit la base, et qui contrôle les imports.
import { Base, PARAMETRES_DEFAUT, type Parametres } from './base'
import { FORMAT } from './format'
import type { Personnage, Sauvegarde } from './personnage'
import type { Lancer } from './base'
import { campagneDe, type Campagne } from './campagne'
import type { Contenus, Textes } from '../referentiel'

export type CopieNiveau = { id: string; personnage: string; niveau: number; fiche: Personnage; creeLe: string }
const niveauDe = (p: Personnage) => p.niveaux.reduce((s, n) => s + n.niveau, 0)

export { FORMAT } from './format'
export type { Sauvegarde } from './personnage'

// Les schémas de contrôle (zod) ne sont chargés qu'au premier enregistrement ou import :
// ils ne pèsent pas sur le démarrage.
const schemas = () => import('./personnage')
const modulePack = () => import('./pack')

export class Depot {
  constructor(readonly base = new Base()) {}

  async parametres(): Promise<Parametres> {
    return (await this.base.parametres.get('app')) ?? PARAMETRES_DEFAUT
  }
  async changerParametres(modif: Partial<Omit<Parametres, 'id'>>) {
    await this.base.parametres.put({ ...(await this.parametres()), ...modif })
  }

  // Premier lancement du POC : Demir est déjà là.
  async initialiser() {
    if ((await this.base.personnages.count()) === 0) {
      const { DEMIR } = await import('./demir') // lot 6c : chargé seulement à la première ouverture (poids au démarrage)
      await this.base.personnages.put({ ...DEMIR, modifieLe: new Date().toISOString() })
      await this.changerParametres({ personnageOuvert: DEMIR.id })
    }
  }

  liste() {
    return this.base.personnages.orderBy('nom').toArray()
  }
  lire(id: string) {
    return this.base.personnages.get(id)
  }
  // Enregistrement automatique : chaque changement est vérifié puis écrit.
  async enregistrer(p: Personnage) {
    const ok = (await schemas()).Personnage.parse({ ...p, modifieLe: new Date().toISOString() })
    await this.base.personnages.put(ok)
    return ok
  }
  async supprimer(id: string) {
    await this.base.transaction('rw', this.base.personnages, this.base.lanceur, this.base.copiesNiveau, async () => {
      await this.base.personnages.delete(id)
      await this.base.lanceur.where('personnage').equals(id).delete()
      await this.base.copiesNiveau.where('personnage').equals(id).delete()
    })
  }
  async dupliquer(id: string) {
    const p = await this.lire(id)
    if (!p) return null
    return this.enregistrer({ ...p, id: nouvelId(), nom: `${p.nom} (copie)` })
  }

  // ---------- Lot 4 (RM35) : copie de la fiche avant chaque montée, gardée 30 jours ----------
  async garderCopie(c: CopieNiveau) {
    await this.base.copiesNiveau.put(c)
  }
  // La copie qui permet d'annuler la dernière montée : celle du niveau actuel (on annule un niveau à la fois).
  async derniereCopie(p: Personnage): Promise<CopieNiveau | undefined> {
    const toutes = (await this.base.copiesNiveau.where('personnage').equals(p.id).toArray()) as unknown as CopieNiveau[]
    return toutes.filter((c) => c.niveau === niveauDe(p)).sort((a, b) => b.creeLe.localeCompare(a.creeLe))[0]
  }
  // Annuler une montée : la fiche d'avant revient ; les copies des niveaux suivants n'ont plus de sens.
  async annulerMontee(c: CopieNiveau) {
    await this.base.transaction('rw', this.base.personnages, this.base.copiesNiveau, async () => {
      await this.base.personnages.put({ ...c.fiche, modifieLe: new Date().toISOString() })
      const toutes = (await this.base.copiesNiveau.where('personnage').equals(c.personnage).toArray()) as unknown as CopieNiveau[]
      await this.base.copiesNiveau.bulkDelete(toutes.filter((x) => x.niveau >= c.niveau).map((x) => x.id))
    })
    return c.fiche
  }
  // Au lancement : les copies de plus de 30 jours sont effacées.
  async purgerCopies(maintenant = new Date()) {
    const limite = new Date(maintenant.getTime() - 30 * 86_400_000).toISOString()
    await this.base.copiesNiveau.where('creeLe').below(limite).delete()
  }

  // ---------- Lot 6a : campagnes (notes, compagnons), portraits, lanceur libre ----------
  async campagnes(): Promise<Campagne[]> {
    return (await this.base.campagnes.toArray()).map(campagneDe).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  }
  async campagne(id: string | null): Promise<Campagne | null> {
    const c = id ? await this.base.campagnes.get(id) : undefined
    return c ? campagneDe(c) : null
  }
  // RM68 : supprimer une campagne l'efface pour tous les personnages qui y jouent (sauf `sauf`, géré par l'appelant).
  async supprimerCampagne(id: string, sauf?: string) {
    await this.base.transaction('rw', this.base.personnages, this.base.campagnes, async () => {
      await this.base.campagnes.delete(id)
      for (const p of await this.base.personnages.toArray()) {
        if (p.id === sauf || !(p.campagne === id || p.campagnes?.some((x) => x.id === id))) continue
        const campagnes = (p.campagnes ?? []).filter((x) => x.id !== id)
        await this.base.personnages.put({ ...p, campagnes, campagne: p.campagne === id ? null : p.campagne })
      }
    })
  }
  // Noms des autres personnages qui jouent une campagne (pour l'avertissement de suppression).
  async joueursCampagne(id: string, sauf?: string): Promise<string[]> {
    return (await this.base.personnages.toArray()).filter((p) => p.id !== sauf && (p.campagne === id || p.campagnes?.some((x) => x.id === id))).map((p) => p.nom)
  }
  async enregistrerCampagne(c: Campagne) {
    await this.base.campagnes.put(c)
    return c
  }
  async portrait(id: string): Promise<string | null> {
    return ((await this.base.portraits.get(id))?.image as string | undefined) ?? null
  }
  async enregistrerPortrait(image: string): Promise<string> {
    const id = `i_${crypto.randomUUID().slice(0, 8)}`
    await this.base.portraits.put({ id, image })
    return id
  }
  async supprimerPortrait(id: string) {
    await this.base.portraits.delete(id)
  }
  // RM36 : les 20 derniers lancers du personnage, du plus récent au plus ancien.
  async lancers(personnage: string): Promise<Lancer[]> {
    return (await this.base.lanceur.where('personnage').equals(personnage).sortBy('quand')).reverse().slice(0, 20)
  }
  async ajouterLancer(l: Lancer) {
    await this.base.lanceur.add(l)
    const tous = await this.base.lanceur.where('personnage').equals(l.personnage).sortBy('quand')
    if (tous.length > 20) await this.base.lanceur.bulkDelete(tous.slice(0, tous.length - 20).map((x) => x.id!))
  }
  async viderLanceur(personnage: string) {
    await this.base.lanceur.where('personnage').equals(personnage).delete()
  }

  // ---------- Lot 6b : Mes contenus (historique, espèce, sous-classe, sort, don créés par le joueur) ----------
  async contenus(): Promise<ContenuLibre[]> {
    return (await this.base.mesContenus.toArray()) as unknown as ContenuLibre[]
  }
  // Modifier un contenu utilisé s'applique à tous les personnages qui l'utilisent (règle validée au lot 6).
  async enregistrerContenu(c: ContenuLibre) {
    await this.base.mesContenus.put({ ...c, modifieLe: new Date().toISOString() })
  }
  async utilisateursContenu(id: string): Promise<string[]> {
    return (await this.liste()).filter((x) => JSON.stringify(x).includes(`"${id}"`)).map((x) => x.nom)
  }
  async supprimerContenu(id: string): Promise<{ ok: true } | { ok: false; utilisateurs: string[] }> {
    const utilisateurs = await this.utilisateursContenu(id)
    if (utilisateurs.length) return { ok: false, utilisateurs }
    await this.base.mesContenus.delete(id)
    return { ok: true }
  }

  // ---------- Lot 6b : packs privés (RM41 à RM45) ----------
  async packs(): Promise<PackStocke[]> {
    return (await this.base.packs.toArray()) as unknown as PackStocke[]
  }
  // Ajout ou mise à jour : un pack de même identifiant est remplacé (les personnages gardent leurs éléments).
  async ajouterPack(p: PackStocke) {
    await this.base.packs.put({ ...p, partiel: undefined, importeLe: new Date().toISOString() })
  }
  // Les personnages qui utilisent au moins un élément du pack (retrait bloqué, RM44).
  async utilisateursPack(id: string): Promise<string[]> {
    const p = (await this.base.packs.get(id)) as unknown as PackStocke | undefined
    if (!p) return []
    // Un élément aussi fourni par un autre pack (pack global qui reprend un ancien pack) ne bloque pas le retrait.
    const { idsDuPack } = await modulePack()
    const ailleurs = new Set((await this.packs()).filter((x) => x.id !== id).flatMap((x) => idsDuPack(x)))
    const ids = idsDuPack(p).filter((i) => !ailleurs.has(i))
    return (await this.liste()).filter((x) => { const j = JSON.stringify(x); return ids.some((i) => j.includes(`"${i}"`)) }).map((x) => x.nom)
  }
  async retirerPack(id: string): Promise<{ ok: true } | { ok: false; utilisateurs: string[] }> {
    const utilisateurs = await this.utilisateursPack(id)
    if (utilisateurs.length) return { ok: false, utilisateurs }
    await this.base.packs.delete(id)
    return { ok: true }
  }

  // Un personnage embarque sa campagne (notes et compagnons), son portrait et ceux de ses compagnons,
  // et les Mes contenus qu'il utilise (lot 6b).
  async exporter(id?: string): Promise<Sauvegarde> {
    const personnages = id ? [await this.lire(id)].filter((p) => !!p) : await this.liste()
    const campagnes = id
      ? (await this.base.campagnes.bulkGet([...new Set(personnages.flatMap((p) => [p.campagne, ...(p.campagnes ?? []).map((x) => x.id)]).filter((c): c is string => !!c))])).filter((c) => !!c)
      : await this.base.campagnes.toArray()
    const tousContenus = await this.base.mesContenus.toArray()
    const fiche = JSON.stringify(personnages)
    const mesContenus = id ? tousContenus.filter((c) => fiche.includes(`"${c.id}"`)) : tousContenus
    // RM45 : l'export d'un personnage embarque les éléments de pack qu'il utilise ; l'export global, aucun pack.
    const { extraitPour } = await modulePack()
    const packs = id ? (await this.packs()).map((p) => extraitPour(p as never, fiche)).filter((p) => !!p) : []
    const idsPortraits = [...personnages.map((p) => p.portrait), ...campagnes.flatMap((c) => campagneDe(c).compagnons.map((k) => k.portrait))].filter((x): x is string => !!x)
    const portraits = id ? (await this.base.portraits.bulkGet(idsPortraits)).filter((x) => !!x) : await this.base.portraits.toArray()
    await this.changerParametres({ dernierExport: new Date().toISOString() })
    return { format: FORMAT, versionSchema: 1, exporteLe: new Date().toISOString(), personnages, campagnes, mesContenus, portraits, packs }
  }

  // Import vérifié, en deux temps : lire le fichier (et repérer les personnages déjà présents), puis l'ajouter.
  async lireImport(texte: string): Promise<{ ok: true; sauvegarde: Sauvegarde; doublons: string[] } | { ok: false; erreur: string }> {
    let brut: unknown
    try { brut = JSON.parse(texte) } catch { return { ok: false, erreur: 'Ce fichier n’est pas un fichier .json lisible.' } }
    const r = (await schemas()).Sauvegarde.safeParse(brut)
    if (!r.success) {
      const f = (brut as { format?: string })?.format
      return { ok: false, erreur: f === FORMAT ? 'Ce fichier Fiche D&D est abîmé ou incomplet.' : 'Ce fichier ne vient pas de Fiche D&D.' }
    }
    const doublons: string[] = []
    for (const p of r.data.personnages) if (await this.base.personnages.get(p.id)) doublons.push(p.nom)
    return { ok: true, sauvegarde: r.data, doublons }
  }
  // Doublon : « Garder les deux » (défaut, le nouveau reçoit un autre identifiant) ou « Remplacer ».
  // Une campagne déjà présente est remplacée seulement avec « Remplacer ».
  async ajouterImport(s: Sauvegarde, mode: 'garder' | 'remplacer' = 'garder'): Promise<string[]> {
    const ajoutes: string[] = []
    await this.base.transaction('rw', [this.base.personnages, this.base.campagnes, this.base.mesContenus, this.base.portraits, this.base.packs], async () => {
      // Pack embarqué : ajouté s'il manque ; s'il n'existe qu'en partie, ses éléments sont complétés.
      for (const pk of (s.packs ?? []) as unknown as PackStocke[]) {
        const ici = (await this.base.packs.get(pk.id)) as unknown as PackStocke | undefined
        if (!ici) await this.base.packs.put({ ...pk, partiel: true })
        else if (ici.partiel) await this.base.packs.put(fusionPartielle(ici, pk))
      }
      for (const c of s.campagnes) if (mode === 'remplacer' || !(await this.base.campagnes.get(c.id))) await this.base.campagnes.put(c)
      for (const c of s.mesContenus) if (!(await this.base.mesContenus.get(c.id))) await this.base.mesContenus.put(c)
      for (const c of s.portraits) if (!(await this.base.portraits.get(c.id))) await this.base.portraits.put(c)
      for (const p of s.personnages) {
        const existe = await this.base.personnages.get(p.id)
        const q = existe && mode === 'garder' ? { ...p, id: nouvelId(), nom: `${p.nom} (import)` } : p
        await this.base.personnages.put(q)
        ajoutes.push(q.id)
      }
    })
    return ajoutes
  }
  async importer(texte: string, mode: 'garder' | 'remplacer' = 'garder'): Promise<{ ok: true; ajoutes: string[] } | { ok: false; erreur: string }> {
    const l = await this.lireImport(texte)
    return l.ok ? { ok: true, ajoutes: await this.ajouterImport(l.sauvegarde, mode) } : l
  }

  // Rappel d'export : jamais exporté, ou plus vieux que le délai choisi.
  async rappelExport(maintenant = new Date()): Promise<number | null> {
    const prm = await this.parametres()
    if (!prm.dernierExport) return Infinity
    const jours = Math.floor((maintenant.getTime() - new Date(prm.dernierExport).getTime()) / 86_400_000)
    return jours >= prm.rappelJours ? jours : null
  }
}

// Un élément de Mes contenus : même forme que le référentiel, identifiant mc_…, textes recopiés par le joueur.
export type TypeContenu = 'historique' | 'espece' | 'sousClasse' | 'sort' | 'don'
export type ContenuLibre = { id: string; type: TypeContenu; element: { id: string; nom: string } & Record<string, unknown>; textes?: Textes; modifieLe?: string; copieDe?: string }

// Un pack tel qu'il est rangé dans la base (vérifié à l'import par donnees/pack.ts).
export type PackStocke = { id: string; nom: string; version: string; format: string; versionSchema: number; partiel?: boolean; importeLe?: string;
  source?: string; contenus: Contenus; textes?: Textes }
function fusionPartielle(a: PackStocke, b: PackStocke): PackStocke {
  const c: Contenus = {}
  for (const k of ['sorts', 'sousClasses', 'historiques', 'especes', 'dons'] as const) {
    const m = new Map<string, unknown>([...(a.contenus[k] ?? []), ...(b.contenus[k] ?? [])].map((x) => [x.id, x]))
    ;(c as Record<string, unknown[]>)[k] = [...m.values()]
  }
  const t = (k: keyof Textes) => ({ ...a.textes?.[k], ...b.textes?.[k] })
  return { ...a, contenus: c, textes: { sorts: t('sorts') as Textes['sorts'], classes: t('classes') as Record<string, string>, origines: t('origines') as Record<string, string>, pages: t('pages') as Record<string, number> } }
}

export const nouvelId = () => `p_${crypto.randomUUID().slice(0, 8)}`
export const nomFichier = (s: Sauvegarde) =>
  `${s.personnages.length === 1 ? s.personnages[0].nom.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'fiche-dnd-tout'}-${s.exporteLe.slice(0, 10)}.json`

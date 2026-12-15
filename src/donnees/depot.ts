// Accès aux données : le seul endroit qui lit et écrit la base, et qui contrôle les imports.
import { Base, PARAMETRES_DEFAUT, type Parametres } from './base'
import { DEMIR } from './demir'
import { FORMAT } from './format'
import type { Personnage, Sauvegarde } from './personnage'

export type CopieNiveau = { id: string; personnage: string; niveau: number; fiche: Personnage; creeLe: string }
const niveauDe = (p: Personnage) => p.niveaux.reduce((s, n) => s + n.niveau, 0)

export { FORMAT } from './format'
export type { Sauvegarde } from './personnage'

// Les schémas de contrôle (zod) ne sont chargés qu'au premier enregistrement ou import :
// ils ne pèsent pas sur le démarrage.
const schemas = () => import('./personnage')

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

  // Un personnage embarque sa campagne et les Mes contenus qu'il utilise (aucun dans le POC).
  async exporter(id?: string): Promise<Sauvegarde> {
    const personnages = id ? [await this.lire(id)].filter((p) => !!p) : await this.liste()
    const campagnes = id
      ? (await this.base.campagnes.bulkGet(personnages.map((p) => p.campagne).filter((c) => !!c) as string[])).filter((c) => !!c)
      : await this.base.campagnes.toArray()
    const mesContenus = id ? [] : await this.base.mesContenus.toArray()
    const portraits = id ? [] : await this.base.portraits.toArray()
    await this.changerParametres({ dernierExport: new Date().toISOString() })
    return { format: FORMAT, versionSchema: 1, exporteLe: new Date().toISOString(), personnages, campagnes, mesContenus, portraits }
  }

  // Import vérifié. En cas de doublon, « Garder les deux » : le nouveau reçoit un autre identifiant.
  async importer(texte: string): Promise<{ ok: true; ajoutes: string[] } | { ok: false; erreur: string }> {
    let brut: unknown
    try { brut = JSON.parse(texte) } catch { return { ok: false, erreur: 'Ce fichier n’est pas un fichier .json lisible.' } }
    const r = (await schemas()).Sauvegarde.safeParse(brut)
    if (!r.success) {
      const f = (brut as { format?: string })?.format
      return { ok: false, erreur: f === FORMAT ? 'Ce fichier Fiche D&D est abîmé ou incomplet.' : 'Ce fichier ne vient pas de Fiche D&D.' }
    }
    const ajoutes: string[] = []
    await this.base.transaction('rw', [this.base.personnages, this.base.campagnes, this.base.mesContenus, this.base.portraits], async () => {
      for (const c of r.data.campagnes) if (!(await this.base.campagnes.get(c.id))) await this.base.campagnes.put(c)
      for (const c of r.data.mesContenus) if (!(await this.base.mesContenus.get(c.id))) await this.base.mesContenus.put(c)
      for (const c of r.data.portraits) if (!(await this.base.portraits.get(c.id))) await this.base.portraits.put(c)
      for (const p of r.data.personnages) {
        const existe = await this.base.personnages.get(p.id)
        const q = existe ? { ...p, id: nouvelId(), nom: `${p.nom} (import)` } : p
        await this.base.personnages.put(q)
        ajoutes.push(q.id)
      }
    })
    return { ok: true, ajoutes }
  }

  // Rappel d'export : jamais exporté, ou plus vieux que le délai choisi.
  async rappelExport(maintenant = new Date()): Promise<number | null> {
    const prm = await this.parametres()
    if (!prm.dernierExport) return Infinity
    const jours = Math.floor((maintenant.getTime() - new Date(prm.dernierExport).getTime()) / 86_400_000)
    return jours >= prm.rappelJours ? jours : null
  }
}

export const nouvelId = () => `p_${crypto.randomUUID().slice(0, 8)}`
export const nomFichier = (s: Sauvegarde) =>
  `${s.personnages.length === 1 ? s.personnages[0].nom.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'fiche-dnd-tout'}-${s.exporteLe.slice(0, 10)}.json`

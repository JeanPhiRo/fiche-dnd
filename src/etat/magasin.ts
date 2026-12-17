// État de l'application (Zustand) : le personnage ouvert, ses réglages, et l'enregistrement automatique.
import { create } from 'zustand'
import { annoncer } from '../composants/annonce'
import type { Parametres } from '../donnees/base'
import { PARAMETRES_DEFAUT } from '../donnees/base'
import { Depot } from '../donnees/depot'
import type { Personnage } from '../donnees/personnage'
import { epinglesParDefaut } from '../regles/combat'
import { chargerClasses } from '../referentiel'

// Fiche d'avant la règle « Combat = épinglés seulement » : on épingle ce qu'elle affichait d'office.
function initialiserEpingles(p: Personnage | null): Personnage | null {
  if (!p || p.favoris.initialises) return p
  const q = { ...p, favoris: { ...p.favoris, epingles: [...new Set([...p.favoris.epingles, ...epinglesParDefaut(p)])], initialises: true } }
  void depot.enregistrer(q)
  return q
}

export const depot = new Depot()

type Etat = {
  pret: boolean
  erreur: string | null
  personnage: Personnage | null
  parametres: Parametres
  charger: () => Promise<void>
  ouvrir: (id: string) => Promise<void>
  modifier: (changement: (p: Personnage) => Personnage) => void
  regler: (modif: Partial<Omit<Parametres, 'id'>>) => Promise<void>
  // Lot 4 : l'assistant de montée, ouvert par-dessus les onglets ; cible = niveau à atteindre (création à un niveau > 1).
  montee: { cible: number } | null
  ouvrirMontee: (cible?: number) => void
  fermerMontee: () => void
}

export const useMagasin = create<Etat>((set, get) => ({
  pret: false,
  erreur: null,
  personnage: null,
  parametres: PARAMETRES_DEFAUT,
  montee: null,
  ouvrirMontee(cible) {
    const p = get().personnage
    if (p) set({ montee: { cible: cible ?? p.niveaux.reduce((s, n) => s + n.niveau, 0) + 1 } })
  },
  fermerMontee() { set({ montee: null }) },
  async charger() {
    await depot.initialiser()
    await appliquerPacks()
    // Lot 8 : les classes des personnages présents (le plus souvent une ou deux) se chargent avant le premier écran.
    await chargerClasses((await depot.liste()).flatMap((x) => x.niveaux.map((n) => n.classe)))
    void depot.purgerCopies()
    const parametres = await depot.parametres()
    const id = parametres.personnageOuvert ?? (await depot.liste())[0]?.id
    const personnage = initialiserEpingles(id ? ((await depot.lire(id)) ?? null) : null)
    set({ pret: true, parametres, personnage })
  },
  async ouvrir(id) {
    const lu = (await depot.lire(id)) ?? null
    if (lu) await chargerClasses(lu.niveaux.map((n) => n.classe))
    const personnage = initialiserEpingles(lu)
    await get().regler({ personnageOuvert: id })
    set({ personnage })
  },
  // Chaque changement s'affiche tout de suite, puis s'enregistre (sans bouton « Sauvegarder »).
  modifier(changement) {
    const avant = get().personnage
    if (!avant) return
    const apres = changement(avant)
    set({ personnage: apres })
    depot.enregistrer(apres).catch((e: unknown) => set({ erreur: `Enregistrement impossible : ${String(e)}` }))
  },
  async regler(modif) {
    await depot.changerParametres(modif)
    set({ parametres: await depot.parametres() })
  },
}))

// Raccourci pour les écrans : le personnage ouvert, toujours présent une fois chargé.
export const usePerso = () => useMagasin((e) => e.personnage!)
export const useModifier = () => useMagasin((e) => e.modifier)

// Tout lancer fait par l'app (feuilles, repos, montée, jets contre la mort) va dans l'historique du lanceur.
export function noterLancer(libelle: string, des: number[], total: number, garde = -1) {
  const p = useMagasin.getState().personnage
  if (!p) return
  annoncer(`${libelle.replace(/ :.*$/, '')} : ${total}`)
  depot.ajouterLancer({ personnage: p.id, quand: new Date().toISOString(), libelle, des, garde, total }).catch(() => undefined)
}

// Lot 6b : les packs importés et Mes contenus rejoignent le référentiel avant la lecture du personnage.
export async function appliquerPacks() {
  const [packs, contenus] = [await depot.packs(), await depot.contenus()]
  if (!packs.length && !contenus.length) return
  const { fusionner } = await import('../referentiel/fusion')
  for (const p of packs) fusionner(p.contenus, p.textes, 'pack')
  for (const c of contenus) fusionner({ [`${c.type}s`]: [c.element] }, c.textes, 'mes-contenus')
}

export function lancer(faces: number): number {
  const t = new Uint32Array(1)
  crypto.getRandomValues(t)
  return 1 + (t[0] % faces)
}

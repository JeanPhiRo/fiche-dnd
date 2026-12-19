// Lot 6a : journal (résumé), compagnons, portrait, lanceur libre, export et import avec la campagne.
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { Base } from '../src/donnees/base'
import { DEMIR } from '../src/donnees/demir'
import { Depot } from '../src/donnees/depot'
import { Personnage } from '../src/donnees/personnage'
import { campagneDe, notesTriees, nouvelleCampagne, resume, type Campagne } from '../src/regles/journal'
import { formuleLibre, lancerLibre } from '../src/composants/LanceurLibre'

const camp = (): Campagne => ({
  ...nouvelleCampagne('La Mine perdue'),
  notes: [
    { id: 'n1', titre: 'Séance 1', date: '2026-12-01', recit: 'Embuscade gobeline.', points: [{ type: 'pnj', texte: 'Sildar Hallwinter' }, { type: 'lieu', texte: 'Phandaline' }] },
    { id: 'n2', titre: 'Séance 2', date: '2026-12-08', recit: '', points: [{ type: 'pnj', texte: 'sildar hallwinter ' }, { type: 'indice', texte: 'Carte de la mine' }, { type: 'pnj', texte: 'Gundren' }] },
  ],
})

describe('Journal (RM34)', () => {
  it('notes les plus récentes d’abord', () => expect(notesTriees(camp()).map((n) => n.id)).toEqual(['n2', 'n1']))
  it('résumé : points clés regroupés par type, dans l’ordre PNJ, Lieu, Indice', () =>
    expect(resume(camp()).map((g) => g.type.nom)).toEqual(['PNJ', 'Lieu', 'Indice']))
  it('un même PNJ cité deux fois (casse, espaces) n’apparaît qu’une fois, avec ses deux notes', () => {
    const pnj = resume(camp())[0].entrees
    expect(pnj.map((e) => e.texte)).toEqual(['Gundren', 'Sildar Hallwinter'])
    expect(pnj[1].notes).toEqual(['n1', 'n2'])
  })
  it('une campagne incomplète (ancien fichier) se complète', () =>
    expect(campagneDe({ id: 'c1' })).toEqual({ id: 'c1', nom: 'Ma campagne', description: '', enBref: '', notes: [], compagnons: [] }))
})

describe('Lanceur libre (RM36)', () => {
  const tirerMax = (f: number) => f
  const tirer1 = () => 1
  it('formule lisible', () => expect(formuleLibre({ 6: 3 }, 2)).toBe('3d6 + 2'))
  it('formule avec malus', () => expect(formuleLibre({ 20: 1, 4: 1 }, -1)).toBe('1d4 + 1d20 − 1'))
  it('3d6 + 2 entre 5 et 20', () => {
    expect(lancerLibre({ 6: 3 }, 2, 'normal', tirer1).total).toBe(5)
    expect(lancerLibre({ 6: 3 }, 2, 'normal', tirerMax).total).toBe(20)
  })
  it('un seul d20 avec avantage : deux dés, on garde le plus haut', () => {
    let i = 0
    const r = lancerLibre({ 20: 1 }, 0, 'avantage', () => [7, 15][i++])
    expect(r).toEqual({ des: [7, 15], ecarte: 0, total: 15 })
  })
  it('désavantage ignoré s’il y a d’autres dés', () => expect(lancerLibre({ 20: 1, 6: 1 }, 0, 'desavantage', tirer1).des).toHaveLength(2))
})

let depot: Depot
beforeEach(async () => {
  depot = new Depot(new Base(`test6a-${Math.random()}`))
  await depot.initialiser()
})

describe('Données du lot 6a', () => {
  it('historique du lanceur : 20 au plus, le plus récent d’abord, vidé au repos long', async () => {
    for (let i = 0; i < 25; i++) await depot.ajouterLancer({ personnage: DEMIR.id, quand: `2026-12-15T10:${String(i).padStart(2, '0')}:00Z`, libelle: '1d20', des: [i], garde: -1, total: i })
    const l = await depot.lancers(DEMIR.id)
    expect(l).toHaveLength(20)
    expect(l[0].total).toBe(24)
    await depot.viderLanceur(DEMIR.id)
    expect(await depot.lancers(DEMIR.id)).toEqual([])
  })

  it('export d’un personnage : sa campagne (notes, compagnons) et les portraits suivent', async () => {
    const portrait = await depot.enregistrerPortrait('data:image/jpeg;base64,AAAA')
    const portraitK = await depot.enregistrerPortrait('data:image/jpeg;base64,BBBB')
    const c = { ...camp(), compagnons: [{ id: 'k1', nom: 'Lyra', joueur: 'Sam', classe: 'Magicien', niveau: 3, espece: 'Elfe', alignement: '', notes: '', portrait: portraitK }] }
    await depot.enregistrerCampagne(c)
    await depot.enregistrer({ ...DEMIR, campagne: c.id, portrait })
    const s = await depot.exporter(DEMIR.id)
    expect(s.campagnes.map((x) => x.id)).toEqual([c.id])
    expect(s.portraits.map((x) => x.id).sort()).toEqual([portrait, portraitK].sort())

    // Sur un autre téléphone (base vide) : tout revient.
    const autre = new Depot(new Base(`autre-${Math.random()}`))
    const r = await autre.importer(JSON.stringify(s))
    expect(r.ok).toBe(true)
    const p = (await autre.lire(DEMIR.id))!
    expect(p.portrait).toBe(portrait)
    expect(await autre.portrait(portrait)).toBe('data:image/jpeg;base64,AAAA')
    const c2 = (await autre.campagne(p.campagne))!
    expect(c2.notes).toHaveLength(2)
    expect(c2.compagnons[0].nom).toBe('Lyra')
    expect(await autre.portrait(portraitK)).toBe('data:image/jpeg;base64,BBBB')
  })

  it('import d’un doublon : « Garder les deux » donne deux fiches, « Remplacer » une seule', async () => {
    const s = await depot.exporter(DEMIR.id)
    const fichier = JSON.stringify({ ...s, personnages: s.personnages.map((p) => ({ ...p, pv: { actuels: 3, temporaires: 0 } })) })
    const l = await depot.lireImport(fichier)
    expect(l.ok && l.doublons).toEqual(['Demir'])
    await depot.importer(fichier, 'remplacer')
    expect(await depot.liste()).toHaveLength(1)
    expect((await depot.lire(DEMIR.id))!.pv.actuels).toBe(3)
    await depot.importer(fichier, 'garder')
    expect((await depot.liste()).map((p) => p.nom).sort()).toEqual(['Demir', 'Demir (import)'])
  })

  it('le portrait est un champ facultatif de la fiche', () => {
    expect(Personnage.safeParse({ ...DEMIR, portrait: 'i_1' }).success).toBe(true)
    expect(Personnage.safeParse(DEMIR).success).toBe(true)
  })
})

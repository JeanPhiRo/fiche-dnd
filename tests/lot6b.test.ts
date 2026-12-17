// Lot 6b : packs privés (RM41 à RM45) et Mes contenus. Le pack des tests est INVENTÉ : aucun contenu de livre dans le dépôt.
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Base } from '../src/donnees/base'
import { DEMIR } from '../src/donnees/demir'
import { Depot, type PackStocke } from '../src/donnees/depot'
import { lirePack, resumePack, extraitPour, idsDuPack } from '../src/donnees/pack'
import { fusionner, oublier } from '../src/referentiel/fusion'
import { classes, dons, especes, historiques, pageDe, sort, sourceDe, sousClasses, texteSort } from '../src/referentiel'
import { vitesse } from '../src/regles/inventaire'
import { resistances } from '../src/regles/effets'
import { optionsConduit, ressources } from '../src/regles/repos'
import { pvMax } from '../src/regles/defense'
import { blocsDeChoix, brouillonVide } from '../src/regles/creation'

const TEXTE = readFileSync(new URL('./packs/mini-pack.json', import.meta.url), 'utf8')
const depot = (nom: string) => new Depot(new Base(`test-6b-${nom}`))
const avecPack = { ...DEMIR, id: 'p_pecheur', nom: 'Marin', origine: { ...DEMIR.origine, historique: 'pecheur', espece: 'sylvain' },
  choix: [...DEMIR.choix.filter((c) => c.type !== 'don'), { niveau: 1, type: 'don' as const, ref: 'pied-marin', source: 'historique' }] }

describe('Lecture d’un pack (RM41)', () => {
  it('le mini-pack inventé est valide', () => {
    const r = lirePack(TEXTE)
    expect(r.ok).toBe(true)
    if (r.ok) expect(resumePack(r.pack)).toBe('1 sous-classe, 2 sorts, 1 historique, 1 espèce, 1 don')
  })
  it('refuse un fichier qui n’est pas un pack', () => expect(lirePack('{"format":"fiche-dnd"}')).toEqual({ ok: false, erreur: 'Ce fichier n’est pas un pack Fiche D&D.' }))
  it('refuse un pack qui remplace un élément du SRD', () => {
    const p = JSON.parse(TEXTE); p.contenus.sorts[0].id = 'soins'
    const r = lirePack(JSON.stringify(p))
    expect(r.ok).toBe(false); if (!r.ok) expect(r.erreur).toContain('soins')
  })
  it('refuse un identifiant en double', () => {
    const p = JSON.parse(TEXTE); p.contenus.dons[0].id = 'pecheur'
    expect(lirePack(JSON.stringify(p)).ok).toBe(false)
  })
  it('refuse un pack abîmé', () => {
    const p = JSON.parse(TEXTE); delete p.contenus.historiques[0].competences
    expect(lirePack(JSON.stringify(p)).ok).toBe(false)
  })
})

describe('Fusion avec le SRD (RM42)', () => {
  it('les éléments rejoignent les listes, avec leur source', async () => {
    const r = lirePack(TEXTE); if (!r.ok) throw new Error()
    fusionner(r.pack.contenus, r.pack.textes, 'pack')
    expect(historiques.pecheur.nom).toBe('Pêcheur')
    expect(especes.sylvain.vitesse).toBe(9)
    expect(dons['pied-marin'].categorie).toBe('origine')
    expect(sousClasses['domaine-du-brouillard'].classe).toBe('clerc')
    expect(classes.clerc.sousClasses).toContain('domaine-du-brouillard')
    expect(sort('voile-de-brume')?.niveau).toBe(1)
    expect(sourceDe('pecheur')).toBe('pack')
    expect(sourceDe('soins')).toBe('srd')
    expect(pageDe('voile-de-brume')).toBe(999)
    expect((await texteSort('voile-de-brume'))?.texte).toContain('brume')
  })
  it('le moteur applique les effets du pack (don et trait)', () => {
    expect(vitesse(avecPack as never).metres).toBe(10.5)
    expect(resistances(avecPack as never)).toContain('poison')
  })
  it('oublier retire les éléments, jamais le SRD', () => {
    oublier(['voile-de-brume', 'soins'])
    expect(sort('voile-de-brume')).toBeUndefined()
    expect(sort('soins')).toBeDefined()
    const r = lirePack(TEXTE); if (r.ok) fusionner(r.pack.contenus, r.pack.textes, 'pack')
  })
})

describe('Stockage, retrait et export (RM43 à RM45)', () => {
  const pack = () => { const r = lirePack(TEXTE); if (!r.ok) throw new Error(); return r.pack as PackStocke }
  it('ajout, puis mise à jour du même pack', async () => {
    const d = depot('maj')
    await d.ajouterPack(pack())
    await d.ajouterPack({ ...pack(), version: '1.1' })
    const l = await d.packs()
    expect(l).toHaveLength(1); expect(l[0].version).toBe('1.1'); expect(l[0].importeLe).toBeTruthy()
  })
  it('retrait bloqué tant qu’un personnage l’utilise', async () => {
    const d = depot('retrait')
    await d.ajouterPack(pack())
    await d.enregistrer(avecPack as never)
    expect(await d.retirerPack('mini-pack-test')).toEqual({ ok: false, utilisateurs: ['Marin'] })
    await d.supprimer('p_pecheur')
    expect(await d.retirerPack('mini-pack-test')).toEqual({ ok: true })
  })
  it('retrait permis quand un autre pack fournit les mêmes éléments (pack global)', async () => {
    const d = depot('retrait-global')
    await d.ajouterPack(pack())
    await d.ajouterPack({ ...pack(), id: 'pack-global-test', nom: 'Global' })
    await d.enregistrer(avecPack as never)
    expect(await d.retirerPack('mini-pack-test')).toEqual({ ok: true })
    expect(await d.retirerPack('pack-global-test')).toEqual({ ok: false, utilisateurs: ['Marin'] })
  })
  it('l’export d’un personnage embarque seulement les éléments qu’il utilise', async () => {
    const d = depot('export')
    await d.ajouterPack(pack())
    await d.enregistrer(avecPack as never)
    const s = await d.exporter('p_pecheur')
    expect(s.packs).toHaveLength(1)
    const p = s.packs[0] as unknown as PackStocke
    expect(p.partiel).toBe(true)
    expect(idsDuPack(p).sort()).toEqual(['pecheur', 'pied-marin', 'sylvain'])
    expect(Object.keys(p.textes?.origines ?? {}).sort()).toEqual(['historique:pecheur', 'sylvain:ecorce'])
    // L'export global n'embarque aucun pack.
    expect((await d.exporter()).packs).toEqual([])
    // Sur un autre téléphone, le pack partiel est rangé avec le personnage.
    const autre = depot('export-autre')
    const r = await autre.importer(JSON.stringify(s))
    expect(r.ok).toBe(true)
    expect((await autre.packs())[0]).toMatchObject({ id: 'mini-pack-test', partiel: true })
  })
  it('extrait vide si le personnage n’utilise rien du pack', () => expect(extraitPour(pack() as never, JSON.stringify(DEMIR))).toBeNull())
})

describe('Mes contenus', () => {
  it('suppression bloquée si un personnage l’utilise', async () => {
    const d = depot('contenus')
    await d.enregistrerContenu({ id: 'mc_ermite-1234', type: 'historique', element: { id: 'mc_ermite-1234', nom: 'Ermite' } })
    await d.enregistrer({ ...DEMIR, origine: { ...DEMIR.origine, historique: 'mc_ermite-1234' } })
    expect(await d.supprimerContenu('mc_ermite-1234')).toEqual({ ok: false, utilisateurs: ['Demir'] })
    expect((await d.exporter(DEMIR.id)).mesContenus.map((c) => c.id)).toEqual(['mc_ermite-1234'])
  })
})

describe('Moteur : ce qu’un pack ou Mes contenus peut décrire (lot 6b)', () => {
  const r = lirePack(TEXTE)
  if (r.ok) fusionner(r.pack.contenus, r.pack.textes, 'pack')
  const brume = (niveau: number) => ({ ...DEMIR, niveaux: [{ ...DEMIR.niveaux[0], niveau, sousClasse: 'domaine-du-brouillard' }] })
  it('utilisations = modificateur de Sagesse, et repos court à partir du niveau indiqué', () => {
    expect(ressources(brume(3)).find((x) => x.id === 'pas-de-brume')).toMatchObject({ total: 3, recharge: 'repos-long' })
    expect(ressources(brume(6)).find((x) => x.id === 'pas-de-brume')).toMatchObject({ total: 3, recharge: 'repos-court' })
  })
  it('une option de Conduit divin d’un autre domaine, sans Survivance', () => {
    const ids = optionsConduit(brume(3), 13, 3).map((o) => o.id)
    expect(ids).toContain('souffle-de-brume'); expect(ids).not.toContain('survivance')
    expect(optionsConduit(brume(3), 13, 3).find((o) => o.id === 'souffle-de-brume')?.regle.cle).toBe('domaine-du-brouillard:souffle-de-brume')
    expect(optionsConduit(DEMIR, 13, 3).map((o) => o.id)).toContain('survivance')
  })
  it('un trait d’espèce de niveau 5 ne compte qu’à partir du niveau 5 (bonus de PV max fixe)', () => {
    const s3 = { ...DEMIR, origine: { ...DEMIR.origine, espece: 'sylvain' } }
    const s5 = { ...s3, niveaux: [{ ...s3.niveaux[0], niveau: 5 }] }
    expect(pvMax({ ...s3, niveaux: s5.niveaux }) - pvMax({ ...DEMIR, niveaux: s5.niveaux })).toBe(5)
    expect(pvMax(s3) - pvMax(DEMIR)).toBe(0)
  })
  it('un historique « outil d’artisan au choix » propose les 17 outils d’artisan', () => {
    const blocs = blocsDeChoix({ ...brouillonVide(), classe: 'clerc', historique: 'pecheur', espece: 'humain' })
    expect(blocs.find((b) => b.type === 'outil')?.parmi).toHaveLength(17)
  })
})

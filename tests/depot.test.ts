import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { Base } from '../src/donnees/base'
import { DEMIR } from '../src/donnees/demir'
import { Depot, nomFichier } from '../src/donnees/depot'

let depot: Depot
beforeEach(async () => {
  depot = new Depot(new Base(`test-${Math.random()}`))
  await depot.initialiser()
})

describe('Données locales', () => {
  it('Demir est préchargé et ouvert au premier lancement', async () => {
    expect((await depot.liste()).map((p) => p.nom)).toEqual(['Demir'])
    expect((await depot.parametres()).personnageOuvert).toBe(DEMIR.id)
  })
  it('enregistrement vérifié : une fiche invalide est refusée', async () => {
    await expect(depot.enregistrer({ ...DEMIR, nom: '' })).rejects.toThrow()
    const ok = await depot.enregistrer({ ...DEMIR, pv: { actuels: 10, temporaires: 0 } })
    expect((await depot.lire(DEMIR.id))!.pv.actuels).toBe(10)
    expect(ok.modifieLe > DEMIR.modifieLe).toBe(true)
  })
  it('export puis import : « Garder les deux » en cas de doublon', async () => {
    const s = await depot.exporter(DEMIR.id)
    expect(s.personnages).toHaveLength(1)
    expect(nomFichier(s)).toMatch(/^demir-\d{4}-\d{2}-\d{2}\.json$/)
    const r = await depot.importer(JSON.stringify(s))
    expect(r.ok).toBe(true)
    const liste = await depot.liste()
    expect(liste).toHaveLength(2)
    expect(new Set(liste.map((p) => p.id)).size).toBe(2)
    expect(liste.map((p) => p.nom)).toEqual(['Demir', 'Demir (import)'])
  })
  it('import refusé : fichier illisible, étranger ou abîmé', async () => {
    expect(await depot.importer('pas du json')).toMatchObject({ ok: false })
    expect(await depot.importer('{"a":1}')).toMatchObject({ ok: false, erreur: 'Ce fichier ne vient pas de Fiche D&D.' })
    expect(await depot.importer('{"format":"fiche-dnd","versionSchema":1}')).toMatchObject({ ok: false, erreur: 'Ce fichier Fiche D&D est abîmé ou incomplet.' })
  })
  it('rappel d’export après 14 jours', async () => {
    expect(await depot.rappelExport()).toBe(Infinity)
    await depot.exporter()
    expect(await depot.rappelExport()).toBeNull()
    expect(await depot.rappelExport(new Date(Date.now() + 15 * 86_400_000))).toBe(15)
  })
  it('supprimer et dupliquer', async () => {
    const copie = (await depot.dupliquer(DEMIR.id))!
    expect(copie.nom).toBe('Demir (copie)')
    await depot.supprimer(DEMIR.id)
    expect((await depot.liste()).map((p) => p.id)).toEqual([copie.id])
  })
})

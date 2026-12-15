import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { Arme, Armure, Aptitude, Classe, Competence, Etat, Sort, TexteSort } from '../src/referentiel/schemas'
import { aptitudes, armes, armure, armures, arme, chargerTextesSorts, classes, competences, etats, sort, sorts, texteSort } from '../src/referentiel'

describe('Référentiel SRD 5.2.1 FR', () => {
  it('chaque fichier respecte son schéma', () => {
    expect(() => z.array(Sort).parse(sorts)).not.toThrow()
    expect(() => z.array(Arme).parse(armes)).not.toThrow()
    expect(() => z.array(Armure).parse(armures)).not.toThrow()
    expect(() => z.array(Etat).parse(etats)).not.toThrow()
    expect(() => z.array(Aptitude).parse(aptitudes)).not.toThrow()
    expect(() => z.array(Competence).parse(competences)).not.toThrow()
    expect(() => Classe.parse(classes.clerc)).not.toThrow()
  })

  it('chaque sort a son texte, chargé à la demande', async () => {
    const t = await chargerTextesSorts()
    expect(() => z.record(z.string(), TexteSort).parse(t)).not.toThrow()
    expect(Object.keys(t).sort()).toEqual(sorts.map((s) => s.id).sort())
    expect((await texteSort('soins'))!.niveauSuperieur).toMatch(/2d8/)
    expect(sort('soins')!.calcul.parNiveau).toBe('2d8')
  })

  it('les identifiants sont uniques', () => {
    for (const liste of [sorts, armes, armures, etats, competences]) {
      expect(new Set(liste.map((x) => x.id)).size).toBe(liste.length)
    }
  })

  it('contient les volumes attendus', () => {
    expect(sorts.length).toBe(338)
    expect(armes.length).toBe(38)
    expect(armures.length).toBe(13)
    expect(etats.length).toBe(15) // 14 états + Épuisement
    expect(competences.length).toBe(18)
    expect(sorts.filter((s) => s.classes.includes('Clerc') && s.niveau <= 2).length).toBe(39)
  })

  it('a tous les sorts de Demir, avec le bon calcul', () => {
    const demir = ['assistance', 'flamme-sacree', 'thaumaturgie', 'lumiere', 'stabilisation', 'aide', 'benediction',
      'restauration-partielle', 'soins', 'arme-spirituelle', 'bouclier-de-la-foi', 'detection-de-la-magie',
      'injonction', 'mot-de-guerison', 'priere-de-guerison', 'sanctuaire']
    for (const id of demir) expect(sort(id), id).toBeDefined()
    expect(sort('flamme-sacree')!.calcul).toMatchObject({ type: 'sauvegarde', carac: 'dex', degats: { de: '1d8', type: 'radiants' } })
    expect(sort('arme-spirituelle')!.calcul).toMatchObject({ type: 'attaque', degats: { de: '1d8', type: 'force', modificateur: true } })
    expect(sort('soins')!.calcul.soins).toEqual({ de: '2d8', modificateur: true })
    expect(sort('mot-de-guerison')!.calcul.soins).toEqual({ de: '2d4', modificateur: true })
    expect(sort('injonction')!.calcul).toMatchObject({ type: 'sauvegarde', carac: 'sag' })
    expect(sort('sanctuaire')!.calcul.type).toBe('aucun')
    expect(sort('detection-de-la-magie')!.rituel).toBe(true)
    expect(sort('arme-spirituelle')!.concentration).toBe(true)
  })

  it('a les armes et armures de Demir', () => {
    expect(arme('masse-d-armes')).toMatchObject({ degats: { de: '1d6', type: 'contondants' }, botte: 'Sape', poids: '2 kg' })
    expect(arme('javeline')).toMatchObject({ portee: [9, 36], botte: 'Ralentissement' })
    expect(armure('cotte-de-mailles')).toMatchObject({ ca: 16, calculCa: 'fixe', force: 13, discretionDesavantage: true, poids: '27,5 kg' })
    expect(armure('bouclier')).toMatchObject({ ca: 2, calculCa: 'bonus' })
    expect(armure('demi-plate')).toMatchObject({ ca: 15, calculCa: 'dex-max-2' })
  })

  it('a la table du Clerc', () => {
    const p = classes.clerc.progression
    expect(p[2]).toMatchObject({ niveau: 3, maitrise: 2, conduit: 2, mineurs: 3, prepares: 6, emplacements: [4, 2] })
    expect(p[19].emplacements).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1])
    for (const id of classes.clerc.sousClasses['domaine-de-la-vie'].sortsToujoursPrepares['3']) expect(sort(id), id).toBeDefined()
  })
})

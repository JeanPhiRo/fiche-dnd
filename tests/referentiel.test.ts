import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  Arme, Armure, Classe, Competence, Don, Espece, Etat, Historique, Langue, LigneEquipement, Objet, Sort, SousClasse, TexteSort,
} from '../src/referentiel/schemas'
import {
  armes, armure, armures, arme, chargerEquipement, chargerTextes, chargerTextesSorts, classes, colonne, competences, dons, especes,
  historiques, langues, sort, sorts, sousClasses, texteSort,
} from '../src/referentiel'
import etats from '../referentiel/etats.json'
import textesCompetences from '../referentiel/textes/competences.json'

const valeurs = <T>(r: Record<string, T>) => Object.values(r)

describe('Référentiel SRD 5.2.1 FR : schémas et volumes', () => {
  it('chaque fichier respecte son schéma', async () => {
    z.array(Sort).parse(sorts)
    z.array(Arme).parse(armes)
    z.array(Armure).parse(armures)
    z.array(Etat).parse(etats)
    z.array(Competence).parse(competences)
    z.array(Classe).parse(valeurs(classes))
    z.array(SousClasse).parse(valeurs(sousClasses))
    z.array(Espece).parse(valeurs(especes))
    z.array(Historique).parse(valeurs(historiques))
    z.array(Don).parse(valeurs(dons))
    z.array(Langue).parse(langues)
    z.array(Objet).parse(await chargerEquipement())
  })

  it('contient les volumes attendus', async () => {
    expect(sorts.length).toBe(338)
    expect(armes.length).toBe(38)
    expect(armures.length).toBe(13)
    expect(etats.length).toBe(17) // 14 états + Épuisement + Concentration et Résistance (règles)
    expect(competences.length).toBe(18)
    for (const c of competences) expect((textesCompetences as Record<string, string>)[c.id]?.length, c.id).toBeGreaterThan(20)
    expect(Object.keys(classes).sort()).toEqual(['barbare', 'barde', 'clerc', 'druide', 'ensorceleur', 'guerrier', 'magicien', 'moine', 'occultiste', 'paladin', 'rodeur', 'roublard'])
    expect(Object.keys(sousClasses).sort()).toEqual(['cercle-de-la-terre', 'champion', 'chasseur', 'college-du-savoir', 'credo-de-la-paume', 'domaine-de-la-vie', 'evocateur', 'protecteur-fielon', 'serment-de-devotion', 'sorcellerie-draconique', 'voie-du-berserker', 'voleur'])
    expect(Object.keys(especes).length).toBe(9)
    expect(Object.keys(historiques).sort()).toEqual(['acolyte', 'criminel', 'sage', 'soldat'])
    expect(Object.keys(dons).length).toBe(17)
    expect(valeurs(dons).filter((d) => d.categorie === 'origine').map((d) => d.id).sort()).toEqual(['doue', 'initie-a-la-magie', 'sauvagerie-martiale', 'vigilant'])
    expect(langues.length).toBe(19)
    const eq = await chargerEquipement()
    expect(eq.filter((o) => o.type === 'outil').length).toBe(25)
    expect(eq.filter((o) => o.id.startsWith('paquetage-')).length).toBe(7)
    expect(eq.filter((o) => o.type === 'monture').length).toBe(8)
    expect(sorts.filter((s) => s.classes.includes('Clerc') && s.niveau <= 2).length).toBe(39)
  })

  it('les identifiants sont uniques', async () => {
    const eq = await chargerEquipement()
    for (const liste of [sorts, armes, armures, etats, competences, langues, eq, [...armes, ...armures, ...eq]]) {
      expect(new Set(liste.map((x) => x.id)).size).toBe(liste.length)
    }
  })
})

describe('Référentiel : les références tiennent', () => {
  const effets = () => [
    ...valeurs(classes).flatMap((c) => c.aptitudes.flatMap((a) => [...(a.effets ?? []), ...(a.options ?? []).flatMap((o) => o.effets ?? [])])),
    ...valeurs(sousClasses).flatMap((s) => s.aptitudes.flatMap((a) => a.effets ?? [])),
    ...valeurs(especes).flatMap((e) => e.traits.flatMap((t) => [...(t.effets ?? []), ...(t.options ?? []).flatMap((o) => o.effets ?? [])])),
    ...valeurs(dons).flatMap((d) => d.effets),
  ]
  const idsCompetences = new Set(competences.map((c) => c.id))

  it('chaque sort cité existe', () => {
    for (const e of effets()) if (e.type === 'sort') expect(sort(e.sort), e.sort).toBeDefined()
    for (const s of valeurs(sousClasses)) for (const ids of Object.values(s.sortsToujoursPrepares ?? {})) for (const id of ids) expect(sort(id), id).toBeDefined()
  })

  it('chaque compétence citée existe', () => {
    for (const c of valeurs(classes)) for (const id of c.competences.parmi) expect(idsCompetences.has(id), id).toBe(true)
    for (const h of valeurs(historiques)) for (const id of h.competences) expect(idsCompetences.has(id), id).toBe(true)
    for (const e of effets()) if (e.type === 'maitrise' && e.domaine === 'competence') for (const id of e.parmi ?? []) expect(idsCompetences.has(id), id).toBe(true)
  })

  it('chaque sous-classe, don et outil cité existe', async () => {
    const eq = new Map((await chargerEquipement()).map((o) => [o.id, o]))
    for (const c of valeurs(classes)) for (const id of c.sousClasses) expect(sousClasses[id]?.classe, id).toBe(c.id)
    for (const h of valeurs(historiques)) {
      expect(dons[h.don.id]?.categorie, h.don.id).toBe('origine')
      if ('ref' in h.outil) expect(eq.get(h.outil.ref)?.type, h.outil.ref).toBe('outil')
      else expect(eq.get(h.outil.choix)?.type, h.outil.choix).toBe('outil')
    }
  })

  it('chaque objet d’un équipement de départ ou d’un paquetage existe', async () => {
    const eq = await chargerEquipement()
    const connus = new Map([...armes, ...armures, ...eq].map((o) => [o.id, o as { id: string; variantes?: { id: string }[] }]))
    const verifier = (l: LigneEquipement) => {
      if (!('ref' in l) || l.ref === '@outil-de-classe') return
      expect(connus.has(l.ref), l.ref).toBe(true)
      if (l.variante) expect(connus.get(l.ref)!.variantes?.some((v) => v.id === l.variante), l.variante).toBe(true)
    }
    for (const x of [...valeurs(classes), ...valeurs(historiques)]) for (const ls of Object.values(x.equipement)) ls.forEach(verifier)
    for (const o of eq) if (o.type === 'materiel') (o.contenu ?? []).forEach(verifier)
    // Seul objet libre accepté : les bourses du Criminel, absentes des tables du SRD.
    const libres = [...valeurs(classes), ...valeurs(historiques)].flatMap((x) => Object.values(x.equipement).flat()).filter((l) => 'nom' in l)
    expect(libres).toEqual([{ nom: 'Grimoire', quantite: 1 }, { nom: 'Bourses', quantite: 2 }])
  })

  it('chaque élément a son texte, chargé à la demande', async () => {
    const tc = await chargerTextes('classes')
    for (const c of valeurs(classes)) for (const a of c.aptitudes) expect(tc[`${c.id}:${a.id}`]?.length, `${c.id}:${a.id}`).toBeGreaterThan(50)
    for (const s of valeurs(sousClasses)) for (const a of s.aptitudes) expect(tc[`${s.id}:${a.id}`]?.length, `${s.id}:${a.id}`).toBeGreaterThan(50)
    const to = await chargerTextes('origines')
    for (const h of valeurs(historiques)) expect(to[`historique:${h.id}`]?.length, h.id).toBeGreaterThan(50)
    for (const d of valeurs(dons)) expect(to[`don:${d.id}`]?.length, d.id).toBeGreaterThan(50)
    for (const e of valeurs(especes)) for (const t of e.traits) expect(to[`${e.id}:${t.id}`]?.length, `${e.id}:${t.id}`).toBeGreaterThan(20)
    const te = await chargerTextes('equipement')
    for (const o of await chargerEquipement()) if (o.type !== 'monture') expect(te[`objet:${o.id}`] ?? (o.id === 'fourrage' || o.id === 'selle-d-equitation' ? 'sans' : undefined), o.id).toBeDefined()
    const ts = await chargerTextesSorts()
    z.record(z.string(), TexteSort).parse(ts)
    expect(Object.keys(ts).sort()).toEqual(sorts.map((s) => s.id).sort())
  })
})

describe('Référentiel : contrôles ponctuels', () => {
  it('sorts de Demir, avec le bon calcul', async () => {
    const demir = ['assistance', 'flamme-sacree', 'thaumaturgie', 'lumiere', 'stabilisation', 'aide', 'benediction',
      'restauration-partielle', 'soins', 'arme-spirituelle', 'bouclier-de-la-foi', 'detection-de-la-magie',
      'injonction', 'mot-de-guerison', 'priere-de-guerison', 'sanctuaire']
    for (const id of demir) expect(sort(id), id).toBeDefined()
    expect(sort('flamme-sacree')!.calcul).toMatchObject({ type: 'sauvegarde', carac: 'dex', degats: { de: '1d8', type: 'radiants' } })
    expect(sort('arme-spirituelle')!.calcul).toMatchObject({ type: 'attaque', degats: { de: '1d8', type: 'force', modificateur: true } })
    expect(sort('soins')!.calcul.soins).toEqual({ de: '2d8', modificateur: true })
    expect(sort('soins')!.calcul.parNiveau).toBe('2d8')
    expect((await texteSort('soins'))!.niveauSuperieur).toMatch(/2d8/)
    expect((await texteSort('divination'))!.texte).toMatch(/^Ce sort vous met en contact/)
    expect(sort('sanctuaire')!.calcul.type).toBe('aucun')
    expect(sort('detection-de-la-magie')!.rituel).toBe(true)
  })

  it('armes et armures', () => {
    expect(arme('masse-d-armes')).toMatchObject({ degats: { de: '1d6', type: 'contondants' }, botte: 'Sape', poids: '2 kg' })
    expect(arme('javeline')).toMatchObject({ portee: [9, 36], botte: 'Ralentissement' })
    expect(armure('cotte-de-mailles')).toMatchObject({ ca: 16, calculCa: 'fixe', force: 13, discretionDesavantage: true, poids: '27,5 kg' })
    expect(armure('demi-plate')).toMatchObject({ ca: 15, calculCa: 'dex-max-2' })
  })

  it('table du Clerc', () => {
    const p = classes.clerc.progression
    expect(p[2]).toMatchObject({ niveau: 3, maitrise: 2, colonnes: { 'conduit-divin': 2, 'sorts-mineurs': 3, 'sorts-prepares': 6 }, emplacements: [4, 2] })
    expect(p[19].emplacements).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1])
    expect(p[19].colonnes).toEqual({ 'conduit-divin': 4, 'sorts-mineurs': 5, 'sorts-prepares': 22 })
    expect(colonne('clerc', 3, 'conduit-divin')).toBe(2)
    expect(classes.clerc).toMatchObject({ deDeVie: 8, sauvegardes: ['sag', 'cha'], incantation: { caracteristique: 'sag' } })
    expect(classes.clerc.maitrises).toEqual({ armes: ['courantes'], armures: ['legere', 'intermediaire', 'bouclier'], outils: [] })
    expect(sousClasses['domaine-de-la-vie'].sortsToujoursPrepares!['3']).toEqual(['aide', 'benediction', 'restauration-partielle', 'soins'])
  })

  it('table du Guerrier et Champion', () => {
    const g = classes.guerrier
    expect(g).toMatchObject({ deDeVie: 10, sauvegardes: ['for', 'con'], competences: { nombre: 2 } })
    expect(g.incantation).toBeUndefined()
    expect(g.maitrises.armes).toEqual(['courantes', 'guerre'])
    expect(g.progression[0].colonnes).toEqual({ 'second-souffle': 2, 'bottes-d-arme': 3 })
    expect(g.progression[19]).toMatchObject({ maitrise: 6, colonnes: { 'second-souffle': 4, 'bottes-d-arme': 6 } })
    expect(g.progression[4].aptitudes.map((a) => a.id)).toEqual(['attaque-supplementaire', 'decalage-tactique'])
    expect(sousClasses.champion.aptitudes.map((a) => a.niveau)).toEqual([3, 3, 7, 10, 15, 18])
    expect(g.equipement.C).toEqual([{ pieces: 155, piece: 'po' }])
  })

  it('origines de Demir : humain, acolyte, Vigilant', () => {
    expect(especes.humain).toMatchObject({ tailles: ['M', 'P'], vitesse: 9, visionDansLeNoir: 0 })
    expect(especes.humain.traits.map((t) => t.id)).toEqual(['competent', 'ingenieux', 'polyvalent'])
    expect(historiques.acolyte).toMatchObject({ caracteristiques: ['int', 'sag', 'cha'], don: { id: 'initie-a-la-magie', liste: 'clerc' }, competences: ['intuition', 'religion'] })
    expect(historiques.acolyte.equipement.A).toContainEqual({ ref: 'parchemin', quantite: 10 })
    expect(dons.vigilant.effets).toContainEqual({ type: 'special', code: 'initiative-maitrise' })
  })

  it('espèces : nain, elfe drow, drakéide', () => {
    expect(especes.nain).toMatchObject({ vitesse: 9, visionDansLeNoir: 36 })
    expect(especes.nain.traits.flatMap((t) => t.effets ?? [])).toContainEqual({ type: 'resistance', degats: 'poison' })
    const drow = especes.elfe.traits.find((t) => t.id === 'lignage-elfique')!.options!.find((o) => o.id === 'drow')!
    expect(drow.effets).toContainEqual({ type: 'bonus', cible: 'vision-dans-le-noir', valeur: 18 }) // 18 m de l'elfe + 18 = 36 m
    expect(especes.drakeide.traits.find((t) => t.id === 'ascendance-draconique')!.options!.length).toBe(10)
  })

  it('équipement : paquetage d’ecclésiastique, outils, montures', async () => {
    const eq = new Map((await chargerEquipement()).map((o) => [o.id, o]))
    const p = eq.get('paquetage-d-ecclesiastique')!
    expect(p).toMatchObject({ poidsKg: 14.5, prix: { valeur: 33, piece: 'po' } })
    expect(p.type === 'materiel' && p.contenu).toContainEqual({ ref: 'rations', quantite: 7 })
    expect(eq.get('outils-de-voleur')).toMatchObject({ caracteristique: 'dex', poidsKg: 0.5, prix: { valeur: 25, piece: 'po' } })
    expect(eq.get('instrument-de-musique')).toMatchObject({ prix: null })
    expect(eq.get('longue-vue')).toMatchObject({ prix: { valeur: 1000, piece: 'po' } })
    expect(eq.get('destrier')).toMatchObject({ type: 'monture', chargeKg: 270 })
    expect(eq.get('munitions')).toMatchObject({ variantes: expect.arrayContaining([expect.objectContaining({ id: 'fleches', quantite: 20, rangement: 'carquois' })]) })
  })
})

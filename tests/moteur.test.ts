// Le moteur de règles sur Demir (clerc humain niveau 3), valeurs attendues = maquettes validées.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { Personnage } from '../src/donnees/personnage'
import { sort } from '../src/referentiel'
import { bonusMaitrise, competencesCalculees, perceptionPassive, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { ajouterTemporaires, appliquerDegats, appliquerSoins, classeArmure, ddConcentration, initiative, jetContreLaMort, pvMax } from '../src/regles/defense'
import { alertes, poids, vitesse } from '../src/regles/inventaire'
import { basculerPreparation, effetSort, emplacements, incantation, preparation, desMineur, sortsDeClasse } from '../src/regles/sorts'
import { attaques } from '../src/regles/combat'
import { changementsReposLong, conduitDivin, depenserDeDeVie, desDeVie, reposCourt, reposLong } from '../src/regles/repos'

const p = DEMIR

describe('Demir est un document valide', () => {
  it('respecte le schéma du personnage', () => expect(Personnage.safeParse(p).success).toBe(true))
})

describe('RM1-RM3 caractéristiques et maîtrise', () => {
  it('valeurs finales = base + bonus d’historique', () => expect(valeurs(p)).toEqual({ for: 13, dex: 10, con: 14, int: 8, sag: 17, cha: 13 }))
  it('bonus de maîtrise par niveau', () => expect([1, 4, 5, 9, 13, 17].map(bonusMaitrise)).toEqual([2, 2, 3, 4, 5, 6]))
  it('jets de sauvegarde du clerc : SAG +5, CHA +3, FOR +1', () => {
    const s = sauvegardes(p)
    expect([s.sag.bonus, s.cha.bonus, s.for.bonus]).toEqual([5, 3, 1])
  })
  it('5 compétences maîtrisées avec leur origine', () => {
    const m = competencesCalculees(p).filter((c) => c.maitrise)
    expect(m.map((c) => c.id).sort()).toEqual(['intuition', 'medecine', 'perception', 'persuasion', 'religion'])
    expect(m.find((c) => c.id === 'religion')).toMatchObject({ bonus: 1, source: 'acolyte' })
    expect(m.find((c) => c.id === 'perception')).toMatchObject({ bonus: 5, source: 'humain' })
  })
  it('Perception passive 15', () => expect(perceptionPassive(p)).toBe(15))
  it('RM31 expertise : maîtrise doublée', () => {
    const c = competencesCalculees({ ...p, expertises: ['perception'] }).find((x) => x.id === 'perception')!
    expect(c).toMatchObject({ bonus: 7, expertise: true })
  })
})

describe('RM4-RM8 défense', () => {
  it('RM4-RM5 PV max 24', () => expect(pvMax(p)).toBe(24))
  it('RM6 CA 18 = cotte de mailles 16 + bouclier 2', () => {
    const ca = classeArmure(p)
    expect(ca.total).toBe(18)
    expect(ca.armureNonMaitrisee).toBeNull()
  })
  it('RM7 armure lourde non maîtrisée sans l’ordre Protecteur', () => {
    const sans = { ...p, choix: p.choix.filter((c) => c.ref !== 'protecteur') }
    expect(classeArmure(sans).armureNonMaitrisee).toBe('Cotte de mailles')
    expect(alertes(sans)[0].id).toBe('armure')
  })
  it('initiative +2 grâce à Vigilant', () => expect(initiative(p)).toEqual({ total: 2, vigilant: true }))
  it('RM26 les dégâts consomment d’abord les PV temporaires', () => {
    const q = { ...p, pv: { actuels: 17, temporaires: 5 } }
    expect(appliquerDegats(q, 8)).toEqual({ actuels: 14, temporaires: 0 })
    expect(appliquerDegats(q, 3)).toEqual({ actuels: 17, temporaires: 2 })
    expect(appliquerDegats(q, 99).actuels).toBe(0)
    expect(ajouterTemporaires(q, 3).temporaires).toBe(5)
  })
  it('les soins ne dépassent pas le maximum', () => expect(appliquerSoins(p, 50).actuels).toBe(24))
  it('RM8 jets contre la mort', () => {
    const q = { ...p, pv: { actuels: 0, temporaires: 0 } }
    expect(jetContreLaMort(q, 20).issue).toBe('debout')
    expect(jetContreLaMort(q, 1).jetsContreLaMort.echecs).toBe(2)
    expect(jetContreLaMort({ ...q, jetsContreLaMort: { reussites: 2, echecs: 0 } }, 12).issue).toBe('stable')
    expect(jetContreLaMort({ ...q, jetsContreLaMort: { reussites: 0, echecs: 2 } }, 5).issue).toBe('mort')
  })
  it('RM12 DD de concentration', () => expect([4, 22, 80].map(ddConcentration)).toEqual([10, 11, 30]))
})

describe('RM13-RM16 sorts', () => {
  it('DD 13 et attaque de sort +5', () => expect(incantation(p)).toMatchObject({ dd: 13, attaque: 5 }))
  it('emplacements 4 et 2, 1 dépensé au niveau 1', () => expect(emplacements(p)).toEqual([{ niveau: 1, total: 4, restants: 3 }, { niveau: 2, total: 2, restants: 2 }]))
  it('RM14 6 sorts préparés sur 6, hors domaine et don', () => expect(preparation(p)).toEqual({ classe: 'clerc', limite: 6, prepares: 6, depassement: false, toujours: 5, affiche: '11/11' }))
  it('RM14 préparation fermée tant qu’il n’y a pas eu de repos long', () => {
    expect(basculerPreparation(p, 'injonction')).toMatchObject({ ok: false, raison: expect.stringContaining('repos long') })
    const apres = reposLong(p)
    expect(apres.preparationOuverte).toBe(true)
    const r = basculerPreparation(apres, 'injonction')
    expect(r.ok && preparation(r.perso).prepares).toBe(5)
  })
  it('RM14 limite de 6 et sorts toujours préparés intouchables', () => {
    const q = reposLong(p)
    expect(basculerPreparation(q, 'rayon-tracant')).toMatchObject({ ok: false, raison: expect.stringContaining('6 sorts préparés sur 6') })
    expect(basculerPreparation(q, 'soins')).toMatchObject({ ok: false, raison: expect.stringContaining('toujours préparé') })
    expect(sortsDeClasse(p).length).toBe(32)
  })
  it('sorts mineurs : dés aux niveaux 5, 11 et 17', () => expect([3, 5, 11, 17].map((n) => desMineur('1d8', n))).toEqual(['1d8', '2d8', '3d8', '4d8']))
  it('RM16 Soins avec Disciple de la Vie : 2d8 + 3 + (2 + niveau)', () => {
    expect(effetSort(p, sort('soins')!).soins).toBe('2d8 + 6')
    expect(effetSort(p, sort('soins')!, 2).soins).toBe('4d8 + 7')
    expect(effetSort(p, sort('mot-de-guerison')!).soins).toBe('2d4 + 6')
  })
  it('Arme spirituelle 1d8 + 3 force', () => expect(effetSort(p, sort('arme-spirituelle')!)).toMatchObject({ degats: '1d8 + 3', typeDegats: 'force' }))
})

describe('RM24 carte Attaques = épinglés seulement', () => {
  it('Demir : 5 épinglés, armes puis sorts, par ordre alphabétique', () => {
    const { favoris } = attaques(p)
    expect(favoris.map((l) => l.nom)).toEqual(['Javeline', 'Masse d’armes', 'Arme spirituelle', 'Flamme sacrée', 'Injonction'])
    expect(favoris[1]).toMatchObject({ genre: 'Attaque', annonce: '+3', degats: '1d6 + 1', typeDegats: 'contondants', sous: 'Corps à corps · 1,50 m', cout: 'action' })
    expect(favoris[0].sous).toBe('Lancer · 9/36 m · reste 4')
    expect(favoris[3]).toMatchObject({ genre: 'Sauvegarde', badge: 'JS Dex', annonce: 'DD 13', cible: 'Dextérité', degats: '1d8', sous: 'Sort mineur · 18 m' })
    expect(favoris[2].cout).toBe('bonus')
  })
  it('pas de limite, et retirer l’épingle retire la ligne', () => {
    const tous = { ...p, favoris: { ...p.favoris, epingles: [...p.favoris.epingles, 'sort:mot-de-guerison', 'sort:soins', 'sort:benediction'] } }
    expect(attaques(tous).favoris).toHaveLength(8)
    expect(attaques(tous).favoris.find((l) => l.sort === 'mot-de-guerison')).toMatchObject({ badge: 'Soins', annonce: '2d4 + 6' })
    const sans = { ...p, favoris: { ...p.favoris, epingles: ['arme:o4'] } }
    expect(attaques(sans).favoris.map((l) => l.nom)).toEqual(['Masse d’armes'])
  })
  it('une arme rangée dans le sac ou un sort non préparé ne s’affiche pas', () => {
    const q = { ...p, objets: p.objets.map((o) => (o.id === 'o4' ? { ...o, place: 'sac' as const } : o)), sorts: p.sorts.filter((s) => s.ref !== 'injonction') }
    expect(attaques(q).favoris.map((l) => l.nom)).toEqual(['Javeline', 'Arme spirituelle', 'Flamme sacrée'])
  })
  it('épingles par défaut : armes équipées et sorts à jet', async () => {
    const { epinglesParDefaut } = await import('../src/regles/combat')
    expect(epinglesParDefaut(p).sort()).toEqual(['arme:o3', 'arme:o4', 'sort:arme-spirituelle', 'sort:flamme-sacree', 'sort:injonction'])
  })
})

describe('RM19 / RM38 charge et alertes', () => {
  it('équipé 37 kg, sac 21,5 kg, capacité 97,5 kg', () => expect(poids(p)).toMatchObject({ equipe: 37, sac: 21.5, total: 58.5, capacite: 97.5, surcharge: false }))
  it('vitesse 9 m sans alerte', () => { expect(vitesse(p).metres).toBe(9); expect(alertes(p)).toEqual([]) })
  it('RM38 surcharge : idole de 45,5 kg → 104 kg, vitesse 1,50 m, bandeau', () => {
    const q = { ...p, objets: [...p.objets, { id: 'o16', ref: null, nom: 'Idole de pierre', quantite: 1, place: 'sac' as const, poidsKg: 45.5 }] }
    expect(poids(q).total).toBe(104)
    expect(vitesse(q).metres).toBe(1.5)
    expect(alertes(q).map((a) => a.id)).toEqual(['surcharge'])
  })
  it('armure lourde sans la Force requise : −3 m', () => {
    const q = { ...p, caracteristiques: { ...p.caracteristiques, for: 12 } }
    expect(vitesse(q).metres).toBe(6)
  })
})

describe('RM9-RM10 repos', () => {
  it('dés de vie : 3 d8, CON +2', () => expect(desDeVie(p)).toEqual({ faces: 8, total: 3, restants: 3, modCon: 2, groupes: [{ faces: 8, total: 3, restants: 3 }] }))
  it('dépenser un dé de vie soigne dé + CON', () => {
    const q = depenserDeDeVie(p, 5)!
    expect(q.pv.actuels).toBe(24)
    expect(q.desDeVieDepenses).toBe(1)
  })
  it('RM9 repos court : conduit divin +1', () => {
    expect(conduitDivin(p)).toEqual({ id: 'conduit-divin', total: 2, restants: 1, classe: 'clerc' })
    expect(conduitDivin(reposCourt(p)).restants).toBe(2)
  })
  it('RM10 repos long : tout revient, épuisement −1, inspiration (Ingénieux)', () => {
    const q = reposLong({ ...p, epuisement: 2, inspiration: false, pv: { actuels: 3, temporaires: 4 } })
    expect(q.pv).toEqual({ actuels: 24, temporaires: 0 })
    expect(emplacements(q).map((e) => e.restants)).toEqual([4, 2])
    expect(q.epuisement).toBe(1)
    expect(q.inspiration).toBe(true)
    expect(conduitDivin(q).restants).toBe(2)
  })
  it('l’écran avant → après ne montre que ce qui change', () => {
    expect(changementsReposLong(p).map((l) => l.libelle)).toEqual(['Points de vie', 'Emplacements de sort', 'Conduit divin'])
  })
})

describe('Lancer de dés', () => {
  const suite = (vals: number[]) => () => vals.shift()!
  it('formule avec dés et bonus', async () => {
    const { lancerFormule, formuleCritique } = await import('../src/regles/des')
    expect(lancerFormule('2d8 + 6', suite([3, 5])).total).toBe(14)
    expect(lancerFormule('1d6 − 1', suite([4])).total).toBe(3)
    expect(formuleCritique('1d8 + 3')).toBe('2d8 + 3')
  })
  it('avantage garde le plus haut, désavantage le plus bas', async () => {
    const { lancerD20 } = await import('../src/regles/des')
    expect(lancerD20('avantage', suite([4, 17]))).toEqual({ des: [4, 17], garde: 1 })
    expect(lancerD20('desavantage', suite([4, 17]))).toEqual({ des: [4, 17], garde: 0 })
  })
})

describe('Conduit divin', () => {
  it('3 options pour Demir, avec DD 13 et les valeurs du niveau 3', async () => {
    const { optionsConduit } = await import('../src/regles/repos')
    const o = optionsConduit(p, 13, 3)
    expect(o.map((x) => x.id)).toEqual(['etincelle-divine', 'renvoi-des-morts-vivants', 'survivance'])
    expect(o[0].des).toBe('1d8 + 3')
    expect(o[2].resume).toMatch(/^15 PV/)
    const { chargerTextes, extraitRegle } = await import('../src/referentiel')
    const t = await chargerTextes('classes')
    expect(o.every((x) => extraitRegle(t[x.regle.cle], x.regle).length > 100)).toBe(true)
    expect(extraitRegle(t['clerc:conduit-divin'], o[0].regle)).toMatch(/^(\*\*)?Étincelle divine\s*[.:].*[^R]$/s)
    // Retour JeanPhi du 2026-12-18 : chaque option ne montre que son texte (le nom de la suivante figure aussi dans l’introduction).
    expect(extraitRegle(t['clerc:conduit-divin'], o[0].regle)).not.toMatch(/Renvoi des morts-vivants\s*[.:]/)
  })
})

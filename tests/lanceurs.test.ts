// Lot 8a : paladin, rôdeur, druide et barde du SRD (règles, création, montée).
import { describe, expect, it } from 'vitest'
import { Personnage } from '../src/donnees/personnage'
import { arme, classes, sorts } from '../src/referentiel'
import { competencesCalculees, maitrisesOutils, sauvegardes } from '../src/regles/caracteristiques'
import { bottesMax, ligneArme } from '../src/regles/combat'
import { blocsDeChoix, brouillonVide, type Brouillon } from '../src/regles/creation'
import { classeArmure, initiative, pvMax } from '../src/regles/defense'
import { languesConnues } from '../src/regles/effets'
import { vitesse } from '../src/regles/inventaire'
import { listeCapacites } from '../src/regles/liste-capacites'
import { besoinsMontee, choixVide, monterNiveau } from '../src/regles/montee'
import { optionsConduit, reposLong, ressources, utiliserRessource } from '../src/regles/repos'
import { basculerPreparation, caracOrigine, emplacements, preparation, sortsDeClasse, sortsDOrigine, sortsMineursMax } from '../src/regles/sorts'
import { AUBIN, MELO, ORLA, VESNA } from './persos/lanceurs'

const a = (p: Personnage, n: number) => ({ ...p, niveaux: [{ ...p.niveaux[0], niveau: n, sousClasse: n >= 3 ? p.niveaux[0].sousClasse : null, pvGagnes: Array.from({ length: n }, (_, i) => p.niveaux[0].pvGagnes[i] ?? p.niveaux[0].pvGagnes[1]) }], choix: p.choix.filter((c) => c.niveau <= n) })
const ligne = (p: Personnage, objet: string) => ligneArme(p, objet, arme(p.objets.find((o) => o.id === objet)!.ref!)!)
const res = (p: Personnage, id: string) => ressources(p).find((x) => x.id === id)
const origine = (p: Personnage) => sortsDOrigine(p).map((x) => x.ref)

describe('Les quatre persos de contrôle sont valides', () => {
  it.each([['Aubin', AUBIN], ['Vesna', VESNA], ['Orla', ORLA], ['Mélo', MELO]])('%s', (_, p) => expect(Personnage.safeParse(p).success).toBe(true))
})

describe('Paladin (Aubin, nain, Dévotion)', () => {
  it('niveau 6 : PV, CA avec Défense, emplacements de demi-lanceur', () => {
    expect(pvMax(AUBIN)).toBe(10 + 5 * 6 + 2 * 6 + 6)
    expect(classeArmure(AUBIN).total).toBe(19)
    expect(emplacements(AUBIN).map((e) => e.total)).toEqual([4, 2])
    expect(emplacements(a(AUBIN, 1)).map((e) => e.total)).toEqual([2])
    expect(emplacements(a(AUBIN, 20)).map((e) => e.total)).toEqual([4, 3, 3, 3, 2])
    expect(bottesMax(a(AUBIN, 1))).toBe(2)
  })
  it('Aura de protection (6) : + Charisme à ses sauvegardes', () => {
    expect(sauvegardes(AUBIN).sag.bonus).toBe(1 + 3 + 3)
    expect(sauvegardes(AUBIN).for.bonus).toBe(3 + 3)
    expect(sauvegardes(a(AUBIN, 5)).sag.bonus).toBe(1 + 3)
  })
  it('Imposition des mains : réserve de 5 PV par niveau, dépensée par plusieurs points', () => {
    expect(res(AUBIN, 'imposition-des-mains')).toMatchObject({ total: 30, restants: 30, recharge: 'repos-long' })
    const u = utiliserRessource(AUBIN, 'imposition-des-mains', () => 1, 12)!
    expect(res(u.perso, 'imposition-des-mains')?.restants).toBe(18)
  })
  it('Châtiment divin (2) et Appel de destrier (5) : toujours préparés, gratuits 1 fois, en Charisme', () => {
    expect(origine(a(AUBIN, 1))).toEqual([])
    expect(origine(a(AUBIN, 2))).toEqual(['chatiment-divin'])
    expect(origine(AUBIN)).toEqual(expect.arrayContaining(['chatiment-divin', 'appel-de-destrier']))
    expect(sortsDOrigine(AUBIN).every((x) => x.gratuit)).toBe(true)
    expect(caracOrigine(AUBIN, 'chatiment-de-paladin')).toBe('cha')
  })
  it('Conduit divin : Perception divine, Arme sacrée, puis Abjuration d’ennemis (9)', () => {
    expect(res(AUBIN, 'conduit-divin')).toMatchObject({ total: 2, reposCourt: 1 })
    expect(optionsConduit(AUBIN, 14, 1).map((o) => o.id)).toEqual(['perception-divine', 'arme-sacree'])
    expect(optionsConduit(a(AUBIN, 9), 14, 1).map((o) => o.id)).toContain('abjuration-d-ennemis')
  })
  it('Frappes radiantes (11) : + 1d8 radiants au corps à corps seulement', () => {
    expect(ligne(AUBIN, 'o3').degats).toBe('1d8 + 3')
    expect(ligne(a(AUBIN, 11), 'o3').degats).toBe('1d8 + 3 + 1d8 radiants')
    expect(ligne(a(AUBIN, 11), 'o3').annonce).toBe('+7')
  })
  it('RM53 : un seul sort remplacé après un repos long', () => {
    const p = reposLong({ ...AUBIN, preparationOuverte: false })
    expect(preparation(p)).toMatchObject({ limite: 6, prepares: 6 })
    const r1 = basculerPreparation(p, 'heroisme')
    expect(r1.ok).toBe(true)
    if (!r1.ok) return
    const r2 = basculerPreparation(r1.perso, 'injonction')
    expect(r2).toMatchObject({ ok: false, mj: true })
    const r3 = basculerPreparation(r1.perso, 'detection-de-la-magie')
    expect(r3.ok).toBe(true)
  })
})

describe('Rôdeur (Vesna, halfeline, Chasseur)', () => {
  it('Ennemi juré : Marque du chasseur toujours préparée (Sagesse) et lancers gratuits selon la table', () => {
    expect(origine(VESNA)).toEqual(['marque-du-chasseur'])
    expect(caracOrigine(VESNA, 'ennemi-jure')).toBe('sag')
    expect(res(VESNA, 'ennemi-jure')?.total).toBe(3)
    expect(res(a(VESNA, 20), 'ennemi-jure')?.total).toBe(6)
  })
  it('Archerie, Expertise de Fin explorateur, Arpenteur (6)', () => {
    expect(ligne(VESNA, 'o2').annonce).toBe('+8')
    expect(competencesCalculees(VESNA).find((c) => c.id === 'survie')?.bonus).toBe(3 + 3 + 3)
    expect(vitesse(VESNA).metres).toBe(9)
    expect(vitesse(a(VESNA, 6)).metres).toBe(12)
  })
  it('montée au niveau 2 : style de combat et une expertise ; au 9 : deux expertises', () => {
    const b = besoinsMontee(a(VESNA, 1))
    expect(b.donStyle).toContain('archerie')
    expect(b.expertise?.nombre).toBe(1)
    expect(besoinsMontee(a(VESNA, 8)).expertise?.nombre).toBe(2)
  })
})

describe('Druide (Orla, naine, Cercle de la Terre)', () => {
  it('Ordre primitif Mage : un sort mineur de plus, Sagesse ajoutée à Arcanes et Nature', () => {
    expect(sortsMineursMax(ORLA)).toBe(4)
    const arcanes = competencesCalculees(ORLA).find((c) => c.id === 'arcanes')!
    expect(arcanes.bonus).toBe(1 + 4)
    expect(arcanes.autres).toEqual([{ libelle: 'Mage (Sagesse)', valeur: 4 }])
  })
  it('Druidique : ajouté aux langues du Druide (aussi en multiclassage), à personne d’autre', () => {
    expect(languesConnues(ORLA)).toEqual([...ORLA.origine.langues, 'druidique'])
    expect(languesConnues({ ...VESNA, niveaux: [...VESNA.niveaux, { classe: 'druide', niveau: 1 } as (typeof VESNA.niveaux)[number]] })).toContain('druidique')
    expect(languesConnues(VESNA)).toEqual(VESNA.origine.langues)
    expect(listeCapacites(ORLA).flatMap((g) => g.capacites).find((c) => c.id === 'm-langues')?.applique[0]).toMatch(/, Druidique$/)
  })
  it('Gardien : armes de guerre et armures intermédiaires', () => {
    const g = { ...ORLA, choix: ORLA.choix.map((c) => (c.source === 'ordre-primitif' ? { ...c, ref: 'gardien' } : c)) }
    expect(sortsMineursMax(g)).toBe(3)
    expect(ligne({ ...g, objets: [{ id: 'x', ref: 'epee-longue', nom: 'Épée longue', quantite: 1, place: 'equipe', poidsKg: 1.5 }] }, 'x').annonce).toBe('+3')
  })
  it('Terres tempérées : sorts du cercle selon le niveau, en Sagesse', () => {
    expect(origine(ORLA)).toEqual(expect.arrayContaining(['communication-avec-les-animaux', 'foulee-brumeuse', 'poigne-electrique', 'sommeil', 'eclair']))
    expect(origine(ORLA)).not.toContain('liberte-de-mouvement')
    expect(origine(a(ORLA, 7))).toContain('liberte-de-mouvement')
    expect(caracOrigine(ORLA, 'sorts-du-cercle-de-la-terre')).toBe('sag')
  })
  it('Forme sauvage : 2, une de plus au repos court ; 4 au niveau 20', () => {
    expect(res(a(ORLA, 1), 'forme-sauvage')).toBeUndefined()
    expect(res(ORLA, 'forme-sauvage')).toMatchObject({ total: 2, reposCourt: 1 })
    expect(res(a(ORLA, 20), 'forme-sauvage')?.total).toBe(4)
  })
  it('création : le Mage donne un bloc de 3 sorts mineurs au lieu de 2', () => {
    const b: Brouillon = { ...brouillonVide(), classe: 'druide', historique: 'soldat', espece: 'nain', options: { 'ordre-primitif': 'mage' } }
    expect(blocsDeChoix(b).find((x) => x.type === 'mineurs')).toMatchObject({ nombre: 3 })
    expect(blocsDeChoix({ ...b, options: {} }).find((x) => x.type === 'option')).toMatchObject({ id: 'ordre-primitif' })
  })
})

describe('Barde (Mélo, halfelin, Collège du Savoir)', () => {
  it('Inspiration bardique : Charisme fois, d8 et repos court dès le niveau 5', () => {
    expect(res(MELO, 'inspiration-bardique')).toMatchObject({ total: 4, recharge: 'repos-court' })
    expect(res(a(MELO, 4), 'inspiration-bardique')?.recharge).toBe('repos-long')
    expect(classes.barde.progression[4].colonnes['de-bardique']).toBe(8)
  })
  it('Touche-à-tout : moitié de la maîtrise aux compétences non maîtrisées et à l’initiative (sans Vigilant)', () => {
    const c = competencesCalculees(MELO)
    expect(c.find((x) => x.id === 'athletisme')?.bonus).toBe(-1 + 1)
    expect(c.find((x) => x.id === 'persuasion')?.bonus).toBe(4 + 3 + 3)
    expect(initiative(MELO).total).toBe(2 + 3)
    const sansVigilant = { ...MELO, choix: MELO.choix.filter((x) => x.ref !== 'vigilant') }
    expect(initiative(sansVigilant)).toMatchObject({ total: 2 + 1, toucheATout: 1 })
    expect(initiative(a(sansVigilant, 1)).total).toBe(2)
  })
  it('Secrets magiques (10) : les listes du Clerc, du Druide et du Magicien', () => {
    const clercSeul = sorts.find((s) => s.niveau === 1 && s.classes.includes('Clerc') && !s.classes.includes('Barde'))!
    expect(sortsDeClasse(MELO).map((s) => s.id)).not.toContain(clercSeul.id)
    expect(sortsDeClasse(a(MELO, 10)).map((s) => s.id)).toContain(clercSeul.id)
  })
  it('RM53 : le repos long ne rouvre pas la préparation, la montée de niveau si (un sort)', () => {
    const p = reposLong({ ...MELO, preparationOuverte: false })
    expect(p.preparationOuverte).toBe(false)
    expect(basculerPreparation(p, 'heroisme')).toMatchObject({ ok: false, mj: true, raison: expect.stringContaining('prochain niveau') })
    const q = monterNiveau(a(p, 5), { ...choixVide(), pv: { mode: 'moyenne', valeur: 5 } })
    expect(q.preparationOuverte).toBe(true)
    const r = basculerPreparation(q, 'heroisme')
    expect(r.ok).toBe(true)
    if (r.ok) expect(basculerPreparation(r.perso, 'fou-rire').ok).toBe(false)
  })
  it('Collège du Savoir (3) : trois compétences à choisir ; Expertise au 2 et au 9', () => {
    const b = besoinsMontee({ ...a(MELO, 2), sorts: MELO.sorts }, { sousClasse: 'college-du-savoir' })
    expect(b.competences).toEqual([expect.objectContaining({ source: 'maitrises-supplementaires', nombre: 3 })])
    expect(besoinsMontee(a(MELO, 1)).expertise?.nombre).toBe(2)
    expect(besoinsMontee(a(MELO, 8)).expertise?.nombre).toBe(2)
  })
  it('maîtrise des instruments ; équipement A avec l’instrument générique', () => {
    expect(maitrisesOutils(MELO)).toContain('instrument-de-musique')
    expect(classes.barde.equipement.A).toContainEqual({ ref: 'instrument-de-musique', quantite: 1 })
  })
})

describe('Niveaux 1 à 20 sans erreur, emplacements conformes à la table', () => {
  it.each([['paladin', AUBIN], ['rodeur', VESNA], ['druide', ORLA], ['barde', MELO]] as const)('%s', (id, p) => {
    for (let n = 1; n <= 20; n++) {
      const q = a(p, n)
      expect(emplacements(q).map((e) => e.total)).toEqual(classes[id].progression[n - 1].emplacements)
      expect(() => [ressources(q), sauvegardes(q), competencesCalculees(q), sortsDOrigine(q), preparation(q), classeArmure(q), vitesse(q)]).not.toThrow()
      if (n < 20) expect(() => besoinsMontee(q, { sousClasse: p.niveaux[0].sousClasse ?? undefined })).not.toThrow()
    }
  })
})

// Lot 7a : roublard, barbare et moine du SRD (règles, création, montée).
import { describe, expect, it } from 'vitest'
import { langueAChoisir, languesConnues } from '../src/regles/effets'
import { Personnage } from '../src/donnees/personnage'
import { classes } from '../src/referentiel'
import { competencesCalculees, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { armeDansCategories } from '../src/regles/categories-armes'
import { attaques, epinglesParDefaut, ligneArme, ligneMainsNues, maitriseArme, MAINS_NUES } from '../src/regles/combat'
import { blocsDeChoix, brouillonVide, creerPersonnage, manque, type Brouillon } from '../src/regles/creation'
import { classeArmure } from '../src/regles/defense'
import { resistances } from '../src/regles/effets'
import { vitesse } from '../src/regles/inventaire'
import { besoinsMontee, choixVide, etapesMontee, manqueMontee, monterNiveau } from '../src/regles/montee'
import { reposCourt, reposLong, ressources, utiliserRessource } from '../src/regles/repos'
import { arme } from '../src/referentiel'
import { KORGA, LIN, SACHA } from './persos/martiaux'
import { fusionner } from '../src/referentiel/fusion'
import type { Contenus } from '../src/referentiel'
import { caracOrigine, caracOrigineFixee, choisirCaracOrigine, sortsDOrigine } from '../src/regles/sorts'
import { maitrisesOutils } from '../src/regles/caracteristiques'

const ligne = (p: Personnage, objet: string) => ligneArme(p, objet, arme(p.objets.find((o) => o.id === objet)!.ref!)!)
const a = (p: Personnage, n: number, sousClasse: string, pv: number[]) => ({ ...p, niveaux: [{ ...p.niveaux[0], niveau: n, sousClasse: n >= 3 ? sousClasse : null, pvGagnes: pv.slice(0, n) }], choix: p.choix.filter((c) => c.niveau <= n) })

describe('Les trois persos de contrôle sont valides', () => {
  it.each([['Sacha', SACHA], ['Korga', KORGA], ['Lin', LIN]])('%s', (_, p) => expect(Personnage.safeParse(p).success).toBe(true))
})

describe('Catégories d’armes restreintes (moine, roublard)', () => {
  it('roublard : armes de guerre Finesse ou Légères', () => {
    expect(classes.roublard.maitrises.armes).toEqual(['courantes', 'guerre-finesse-legere'])
    expect(armeDansCategories(arme('rapiere')!, ['guerre-finesse-legere'])).toBe(true)
    expect(armeDansCategories(arme('cimeterre')!, ['guerre-finesse-legere'])).toBe(true)
    expect(armeDansCategories(arme('epee-a-deux-mains')!, ['guerre-finesse-legere'])).toBe(false)
    expect(maitriseArme(SACHA, arme('epee-a-deux-mains')!)).toBe(false)
  })
  it('moine : armes de guerre Légères seulement', () => {
    expect(armeDansCategories(arme('cimeterre')!, ['guerre-legere'])).toBe(true)
    expect(armeDansCategories(arme('rapiere')!, ['guerre-legere'])).toBe(false)
  })
  it('roublard : outils de voleur ; moine : un outil ou un instrument au choix', () => {
    expect(classes.roublard.maitrises.outils).toEqual(['outils-de-voleur'])
    expect(classes.moine.outilAuChoix).toBe('artisan-ou-instrument')
  })
})

describe('Sacha, roublarde Voleur niveau 6', () => {
  it('Expertise : maîtrise doublée sur 4 compétences', () => {
    const c = Object.fromEntries(competencesCalculees(SACHA).map((x) => [x.id, x]))
    expect(valeurs(SACHA).dex).toBe(19)
    expect(c.discretion.bonus).toBe(4 + 3 + 3)
    expect(c.discretion.expertise).toBe(true)
    expect(c.investigation.bonus).toBe(1 + 3)
  })
  it('attaque sournoise (3d6) sur les armes Finesse ou à distance, jamais ajoutée aux dégâts', () => {
    expect(ligne(SACHA, 'o2')).toMatchObject({ annonce: '+7', degats: '1d8 + 4', sournoise: '3d6' })
    expect(ligne(SACHA, 'o3').sournoise).toBe('3d6')
    expect(ligne(SACHA, 'o4').sournoise).toBeUndefined()
    expect(ligne({ ...SACHA, niveaux: [{ ...SACHA.niveaux[0], niveau: 1 }] }, 'o2').sournoise).toBe('1d6')
  })
  it('Esprit fuyant au niveau 15 : sauvegardes de Sagesse et de Charisme', () => {
    expect(sauvegardes(SACHA).sag.maitrise).toBe(false)
    const q = { ...SACHA, niveaux: [{ ...SACHA.niveaux[0], niveau: 15 }] }
    expect(sauvegardes(q).sag.maitrise).toBe(true)
    expect(sauvegardes(q).cha.maitrise).toBe(true)
  })
  it('montée 5 → 6 : deux expertises de plus, parmi les compétences maîtrisées', () => {
    const p5 = { ...SACHA, niveaux: [{ ...SACHA.niveaux[0], niveau: 5, pvGagnes: [8, 5, 5, 5, 5] }], choix: SACHA.choix.filter((c) => c.niveau <= 5), expertises: ['discretion', 'escamotage'] }
    const b = besoinsMontee(p5)
    expect(b.expertise?.nombre).toBe(2)
    expect(b.expertise?.parmi.sort()).toEqual(['acrobaties', 'investigation', 'perception', 'tromperie'])
    expect(etapesMontee(b)).toContain('choix')
    const ch = { ...choixVide(), pv: { mode: 'moyenne' as const, valeur: 5 }, expertises: ['perception'] }
    expect(manqueMontee(p5, b, 'choix', ch)).toMatch(/encore 1/)
    const q = monterNiveau(p5, { ...ch, expertises: ['perception', 'acrobaties'] })
    expect(q.expertises).toEqual(['discretion', 'escamotage', 'perception', 'acrobaties'])
    expect(q.choix.at(-1)).toMatchObject({ niveau: 6, type: 'expertise', refs: ['perception', 'acrobaties'] })
  })
})

describe('Korga, barbare Berserker niveau 5', () => {
  it('Défense sans armure : 10 + DEX + CON, bouclier permis', () => {
    expect(classeArmure(KORGA).total).toBe(10 + 1 + 2)
    const bouclier = { ...KORGA, objets: KORGA.objets.map((o) => (o.id === 'o3' ? { ...o, place: 'equipe' as const } : o)) }
    expect(classeArmure(bouclier).total).toBe(10 + 1 + 2 + 2)
    const cotte = { ...KORGA, objets: KORGA.objets.map((o) => (o.id === 'o4' ? { ...o, place: 'equipe' as const } : o)) }
    expect(classeArmure(cotte).total).toBe(16)
  })
  it('Déplacement rapide : +3 m sans armure lourde', () => {
    expect(vitesse(KORGA).metres).toBe(10.5 + 3)
    const cotte = { ...KORGA, objets: KORGA.objets.map((o) => (o.id === 'o4' ? { ...o, place: 'equipe' as const } : o)) }
    expect(vitesse(cotte).metres).toBe(10.5)
  })
  it('Rage : une utilisation, mode « rage », dégâts en plus (Force), résistances, fin au repos', () => {
    expect(ressources(KORGA).find((r) => r.id === 'rage')?.total).toBe(3)
    const u = utiliserRessource({ ...KORGA, concentration: 'x' }, 'rage', () => 1)!
    const q = u.perso
    expect(q.modes).toEqual(['rage'])
    expect(q.concentration).toBeNull()
    expect(ressources(q).find((r) => r.id === 'rage')?.restants).toBe(2)
    expect(resistances(q)).toEqual(expect.arrayContaining(['contondants', 'perforants', 'tranchants']))
    expect(ligne(KORGA, 'o1').degats).toBe('1d12 + 4')
    expect(ligne(q, 'o1')).toMatchObject({ degats: '1d12 + 6', rage: 2, frenesie: '2d6' })
    expect(ligne(q, 'o2').rage).toBe(2) // hachette lancée : Force
    expect(reposCourt(q).modes).toEqual([])
    expect(ressources(reposCourt(q)).find((r) => r.id === 'rage')?.restants).toBe(3)
    expect(reposLong(q).modes).toEqual([])
  })
  it('Champion primitif au niveau 20 : FOR et CON +4 (25 au plus)', () => {
    const q = { ...KORGA, niveaux: [{ ...KORGA.niveaux[0], niveau: 20 }] }
    expect(valeurs(q).for).toBe(19 + 4)
    expect(valeurs(q).con).toBe(15 + 4)
  })
  it('montée 2 → 3 : Savoir primal demande une compétence de la liste du barbare', () => {
    const p2 = a(KORGA, 2, 'voie-du-berserker', [12, 7])
    const b = besoinsMontee(p2)
    expect(b.competences).toHaveLength(1)
    expect(b.competences[0].parmi).not.toContain('nature')
    expect(b.competences[0].parmi).toContain('perception')
    const ch = { ...choixVide(), pv: { mode: 'moyenne' as const, valeur: 7 }, sousClasse: 'voie-du-berserker' }
    expect(manqueMontee(p2, b, 'choix', ch)).toMatch(/Savoir primal/)
    const q = monterNiveau(p2, { ...ch, competences: { 'savoir-primal': ['perception'] } })
    expect(competencesCalculees(q).find((c) => c.id === 'perception')?.maitrise).toBe(true)
  })
})

describe('Lin, moine Credo de la Paume niveau 5', () => {
  it('Défense sans armure : 10 + DEX + SAG, ni armure ni bouclier', () => {
    expect(classeArmure(LIN).total).toBe(10 + 3 + 3)
    const bouclier = { ...LIN, objets: LIN.objets.map((o) => (o.id === 'o3' ? { ...o, place: 'equipe' as const } : o)) }
    // Le moine ne maîtrise pas le bouclier : il perd la Défense sans armure sans gagner le +2.
    expect(classeArmure(bouclier).total).toBe(10 + 3)
    expect(classeArmure(bouclier).armureNonMaitrisee).toBe('Bouclier')
  })
  it('Déplacement sans armure : +3 m au niveau 5', () => expect(vitesse(LIN).metres).toBe(12))
  it('Arts martiaux : Mains nues 1d8 + DEX, armes de moine avec le dé d’arts martiaux', () => {
    expect(ligneMainsNues(LIN)).toMatchObject({ annonce: '+6', degats: '1d8 + 3', typeDegats: 'contondants' })
    expect(ligne(LIN, 'o1')).toMatchObject({ annonce: '+6', degats: '1d8 + 3' }) // lance 1d6 → 1d8, Dextérité
    expect(ligne(LIN, 'o2').degats).toBe('1d8 + 3') // dague 1d4 → 1d8
    expect(attaques(LIN).favoris.map((x) => x.id)).toContain(MAINS_NUES)
    expect(epinglesParDefaut(LIN)).toContain(MAINS_NUES)
    expect(ligneMainsNues(SACHA)).toBeNull()
  })
  it('Points de Credo : 5 au niveau 5, tout revient au repos court', () => {
    const r = ressources(LIN).find((x) => x.id === 'credo-du-moine')!
    expect(r.total).toBe(5)
    const q = utiliserRessource(LIN, 'credo-du-moine', () => 1)!.perso
    expect(ressources(reposCourt(q)).find((x) => x.id === 'credo-du-moine')?.restants).toBe(5)
  })
  it('Esprit et corps au niveau 20 : DEX et SAG +4', () => {
    const q = { ...LIN, niveaux: [{ ...LIN.niveaux[0], niveau: 20 }] }
    expect(valeurs(q).dex).toBe(21)
    expect(valeurs(q).sag).toBe(20)
  })
})

describe('Création des martiaux', () => {
  const brouillon = (classe: string, h = 'criminel', e = 'halfelin'): Brouillon => ({ ...brouillonVide(), classe, historique: h, espece: e, etape: 3 })
  it('roublard : bloc Expertise parmi les compétences maîtrisées, gardé dans la fiche', () => {
    const b = { ...brouillon('roublard'), competences: { roublard: ['acrobaties', 'perception', 'investigation', 'tromperie'] } }
    const bloc = blocsDeChoix(b).find((x) => x.type === 'expertise')!
    expect(bloc).toMatchObject({ nombre: 2 })
    expect(manque(b, bloc)).toBe(2)
    const c = { ...b, expertises: ['discretion', 'perception'], equipementClasse: 'A' as const, equipementHistorique: 'A' as const, nom: 'Sacha' }
    expect(manque(c, bloc)).toBe(0)
    // Une compétence décochée perd son expertise.
    expect(manque({ ...c, competences: { roublard: ['acrobaties'] } }, bloc)).toBe(1)
    const p = creerPersonnage(c, [], 'p', '2026-12-16')
    expect(p.expertises).toEqual(['discretion', 'perception'])
  })
  it('roublard : argot des voleurs et une langue de plus au choix', () => {
    const b = { ...brouillon('roublard'), langues: ['elfique', 'nain'] }
    const bloc = blocsDeChoix(b).find((x) => x.type === 'langue-classe')!
    expect(manque(b, bloc)).toBe(1)
    expect(manque({ ...b, langueClasse: 'nain' }, bloc)).toBe(1) // déjà connue
    expect(manque({ ...b, langueClasse: 'infernal' }, bloc)).toBe(0)
    const p = creerPersonnage({ ...b, langueClasse: 'infernal', nom: 'Sacha' }, [], 'p', '2026-12-29')
    expect(languesConnues(p)).toEqual(['commun', 'elfique', 'nain', 'infernal', 'argot-des-voleurs'])
    expect(langueAChoisir(p)).toBe(false)
    // Une fiche d'avant garde ses 3 langues, a l'argot, et peut encore choisir.
    expect(languesConnues(SACHA)).toContain('argot-des-voleurs')
    expect(langueAChoisir(SACHA)).toBe(true)
    expect(blocsDeChoix(brouillon('moine')).some((x) => x.type === 'langue-classe')).toBe(false)
  })
  it('moine : outil ou instrument au choix, rangé dans le sac (équipement A)', async () => {
    const b = { ...brouillon('moine', 'sage', 'humain') }
    const bloc = blocsDeChoix(b).find((x) => x.type === 'outil' && x.source === 'moine')!
    expect(bloc.type === 'outil' && bloc.parmi).toContain('instrument-de-musique')
    const { chargerEquipement } = await import('../src/referentiel')
    const catalogue = await chargerEquipement()
    const p = creerPersonnage({ ...b, outils: { moine: ['materiel-de-brasseur'] }, equipementClasse: 'A', equipementHistorique: 'B', nom: 'Lin' }, catalogue, 'p', '2026-12-16')
    expect(p.objets.map((o) => o.nom)).toContain('Matériel de brasseur')
    expect(p.choix).toContainEqual(expect.objectContaining({ type: 'outils', source: 'moine', refs: ['materiel-de-brasseur'] }))
    expect(epinglesParDefaut(p)).toContain(MAINS_NUES)
  })
})

// Lot 7b : sous-classe d'un pack (inventée ici) qui donne des sorts à un non-lanceur avec une caractéristique fixée,
// et une maîtrise d'outil par effet.
describe('Sous-classe de pack : sorts à caractéristique fixée, outil par effet', () => {
  fusionner({ sousClasses: [{ id: 'voie-du-test', classe: 'barbare', nom: 'Voie du Test', aptitudes: [
    { id: 'murmure-du-test', nom: 'Murmure du test', niveau: 3, caracteristiqueIncantation: ['int'], effets: [{ type: 'sort', sort: 'lumiere', toujoursPrepare: true }] },
    { id: 'outil-du-test', nom: 'Outil du test', niveau: 3, effets: [{ type: 'maitrise', domaine: 'outil', valeurs: ['materiel-d-herboriste'] }] },
  ] }] } as Contenus, undefined, 'pack')
  const p = a(KORGA, 3, 'voie-du-test', [12, 7, 7])
  it('le sort apparaît en origine, en Intelligence, sans choix possible', () => {
    const s = sortsDOrigine(p).find((x) => x.ref === 'lumiere')!
    expect(s.cle).toBe('murmure-du-test')
    expect(caracOrigineFixee(p, s.cle)).toBe('int')
    expect(caracOrigine(choisirCaracOrigine(p, s.cle, 'cha'), s.cle)).toBe('int')
    expect(sortsDOrigine(a(KORGA, 2, 'voie-du-test', [12, 7]))).toEqual([])
  })
  it('la maîtrise d’outil vient de l’effet', () => {
    expect(maitrisesOutils(p)).toContain('materiel-d-herboriste')
  })
})

// Lot 5 : états et épuisement, sorts d'origine, valeurs modifiées à la main, objets magiques.
import { describe, expect, it } from 'vitest'
import { DEMIR } from '../src/donnees/demir'
import { Personnage } from '../src/donnees/personnage'
import objetsMagiques from '../referentiel/objets-magiques.json'
import textesOM from '../referentiel/textes/objets-magiques.json'
import { ObjetMagique } from '../src/referentiel/schemas'
import { competencesCalculees, malusEpuisement, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { attaques, epinglesParDefaut, ligneArme, ligneSort } from '../src/regles/combat'
import { classeArmure, initiative, pvMax } from '../src/regles/defense'
import { estModifie, poserAjustement, resistances } from '../src/regles/effets'
import { ceQueLAppFait, contrainteJet, modeImpose, NOMS_ETATS, appliquerEtat } from '../src/regles/etats'
import { vitesse } from '../src/regles/inventaire'
import { listeCapacites } from '../src/regles/liste-capacites'
import { reposCourt, reposLong } from '../src/regles/repos'
import { caracOrigine, choisirCaracOrigine, estLanceur, gratuitDisponible, incantation, incantationOrigine, incantationPour, sortsDOrigine, utiliserGratuit } from '../src/regles/sorts'
import { arme } from '../src/referentiel'
import { BRANN } from './persos/brann'

const avec = (p: Personnage, ...etats: string[]) => etats.reduce(appliquerEtat, p)

// Inconscient coche aussi À terre (retour du 2026-12-18), d'où le désavantage aux attaques.
describe('États (RM28) : un test par état', () => {
  const attendu: Record<string, { attaque?: boolean; test?: boolean; jsDex?: boolean; init?: 'avantage' | 'desavantage'; avAttaque?: boolean; desavDex?: boolean; vitesse0?: boolean; neutralise?: boolean }> = {
    'a-terre': { attaque: true }, agrippe: { vitesse0: true }, assourdi: {}, aveugle: { attaque: true }, charme: {},
    effraye: { attaque: true, test: true, init: 'desavantage' }, empoisonne: { attaque: true, test: true, init: 'desavantage' }, entrave: { attaque: true, desavDex: true, vitesse0: true },
    etourdi: { init: 'desavantage', jsDex: true, neutralise: true }, inconscient: { init: 'desavantage', attaque: true, jsDex: true, vitesse0: true, neutralise: true }, invisible: { init: 'avantage', avAttaque: true },
    neutralise: { init: 'desavantage', neutralise: true }, paralyse: { init: 'desavantage', jsDex: true, vitesse0: true, neutralise: true }, petrifie: { init: 'desavantage', jsDex: true, vitesse0: true, neutralise: true },
  }
  it('les 14 états du SRD', () => expect(Object.keys(NOMS_ETATS).sort()).toEqual(Object.keys(attendu).sort()))
  for (const [etat, a] of Object.entries(attendu))
    it(`${NOMS_ETATS[etat]}`, () => {
      const p = avec({ ...DEMIR, concentration: 'benediction' }, etat)
      expect(contrainteJet(p, 'attaque').desavantage.length > 0).toBe(!!a.attaque)
      expect(contrainteJet(p, 'test').desavantage.length > 0).toBe(!!a.test)
      expect(contrainteJet(p, 'sauvegarde', 'dex').echec.length > 0).toBe(!!a.jsDex)
      expect(contrainteJet(p, 'sauvegarde', 'sag')).toEqual({ avantage: [], desavantage: [], echec: [] })
      expect(contrainteJet(p, 'attaque').avantage.length > 0).toBe(!!a.avAttaque)
      expect(modeImpose(contrainteJet(p, 'sauvegarde', 'dex'))).toBe(a.desavDex ? 'desavantage' : 'normal')
      expect(contrainteJet(p, 'sauvegarde', 'for').desavantage).toEqual([])
      expect(modeImpose(contrainteJet(p, 'initiative'))).toBe(a.init ?? 'normal')
      expect(vitesse(p).metres === 0).toBe(!!a.vitesse0)
      expect(p.concentration === null).toBe(!!a.neutralise)
      expect(ceQueLAppFait(etat).length > 0).toBe(Object.values(a).some(Boolean))
    })
  it('deux états qui donnent le désavantage : les deux sont nommés', () =>
    expect(contrainteJet(avec(DEMIR, 'aveugle', 'empoisonne'), 'attaque').desavantage).toEqual(['Aveuglé', 'Empoisonné']))
  it('avantage et désavantage s’annulent, même à un contre deux', () => {
    const c = contrainteJet(avec(DEMIR, 'invisible', 'empoisonne', 'neutralise'), 'initiative')
    expect(c).toEqual({ avantage: ['Invisible'], desavantage: ['Empoisonné', 'Neutralisé'], echec: [] })
    expect(modeImpose(c)).toBe('normal')
  })
})

describe('Épuisement (RM11)', () => {
  const p = { ...DEMIR, epuisement: 3 }
  it('niveau 3 : −6 aux d20', () => expect(malusEpuisement(p)).toBe(-6))
  it('niveau 3 : vitesse 9 m → 4,50 m', () => expect(vitesse(p).metres).toBe(4.5))
  it('sur l’attaque d’une arme', () => expect(ligneArme(p, 'o4', arme('javeline')!).bonus).toBe(ligneArme(DEMIR, 'o4', arme('javeline')!).bonus! - 6))
  it('sur les sauvegardes', () => expect(sauvegardes(p).sag.bonus).toBe(sauvegardes(DEMIR).sag.bonus - 6))
  it('un repos long le ramène à 2', () => expect(reposLong(p).epuisement).toBe(2))
  it('un repos court ne le change pas', () => expect(reposCourt(p).epuisement).toBe(3))
})

// Un elfe drow guerrier : il ne lance pas de sorts, mais son lignage lui en donne.
const drow = (niveau: number): Personnage => ({
  ...BRANN, id: 'p_drow', nom: 'Vel',
  origine: { ...BRANN.origine, espece: 'elfe' },
  niveaux: [{ classe: 'guerrier', niveau, sousClasse: niveau >= 3 ? 'champion' : null, pvGagnes: [10, ...Array(niveau - 1).fill(6)] }],
  choix: [...BRANN.choix.filter((c) => c.niveau <= niveau), { niveau: 1, type: 'option', source: 'lignage-elfique', ref: 'drow' }],
})

describe('Sorts d’origine : espèce et Initié à la magie', () => {
  it('un drow guerrier n’est pas lanceur', () => expect(estLanceur(drow(1))).toBe(false))
  it('niveau 1 : Lumières dansantes', () => expect(sortsDOrigine(drow(1)).map((s) => s.ref)).toEqual(['lumieres-dansantes']))
  it('niveau 3 : + Lueurs féeriques, gratuit 1 fois', () => {
    const s = sortsDOrigine(drow(3))
    expect(s.map((x) => x.ref)).toEqual(['lumieres-dansantes', 'lueurs-feeriques'])
    expect(s[1]).toMatchObject({ nomSource: 'Drow', gratuit: true })
  })
  it('niveau 5 : + Ténèbres', () => expect(sortsDOrigine(drow(5)).map((x) => x.ref)).toContain('tenebres'))
  it('caractéristique par défaut : la plus haute de Int, Sag, Cha (Sag 12)', () => expect(caracOrigine(drow(1), 'lignage-elfique')).toBe('sag'))
  it('DD et attaque : 8 + mod + maîtrise', () => expect(incantationOrigine(drow(1), 'lignage-elfique')).toMatchObject({ carac: 'sag', dd: 11, attaque: 3 }))
  it('les sorts du lignage partagent la clé du trait', () => expect(sortsDOrigine(drow(3)).map((s) => s.cle)).toEqual(['lignage-elfique', 'lignage-elfique']))
  it('on peut choisir le Charisme, pour tout le lignage', () => {
    const p = choisirCaracOrigine(drow(3), 'lignage-elfique', 'cha')
    expect(incantationOrigine(p, 'lignage-elfique')).toMatchObject({ carac: 'cha', dd: 10, attaque: 2 })
    expect(incantationPour(p, 'lueurs-feeriques').dd).toBe(10)
    expect(choisirCaracOrigine(p, 'lignage-elfique', 'int').choix.filter((c) => c.source === 'incantation-origine:lignage-elfique')).toHaveLength(1)
  })
  it('Initié et lignage ont chacun leur caractéristique', () => {
    const p = choisirCaracOrigine(DEMIR, 'initie-a-la-magie', 'cha')
    expect(caracOrigine(p, 'initie-a-la-magie')).toBe('cha')
    expect(incantationPour(p, 'injonction').carac).toBe('sag')
  })
  it('le lancer gratuit se dépense et revient au repos long', () => {
    const p = utiliserGratuit(drow(3), 'lueurs-feeriques')
    expect(gratuitDisponible(drow(3), 'lueurs-feeriques')).toBe(true)
    expect(gratuitDisponible(p, 'lueurs-feeriques')).toBe(false)
    expect(gratuitDisponible(reposCourt(p), 'lueurs-feeriques')).toBe(false)
    expect(gratuitDisponible(reposLong(p), 'lueurs-feeriques')).toBe(true)
  })
  it('Demir : sorts d’Initié, gratuit suivi par sortGratuitUtilise', () => {
    expect(sortsDOrigine(DEMIR).map((s) => s.ref)).toEqual(['lumiere', 'stabilisation', 'sanctuaire'])
    expect(caracOrigine(DEMIR, 'initie-a-la-magie')).toBe('sag')
    expect(utiliserGratuit(DEMIR, 'sanctuaire').sortGratuitUtilise).toBe(true)
  })
  it('un sort de classe garde l’incantation de la classe', () => expect(incantationPour(DEMIR, 'injonction')).toEqual(incantation(DEMIR)))
  it('un sort d’origine épinglé apparaît sur Combat', () => {
    const p = { ...drow(3), favoris: { ...drow(3).favoris, epingles: ['sort:lueurs-feeriques'] } }
    expect(attaques(p).favoris.map((l) => l.id)).toEqual(['sort:lueurs-feeriques'])
    expect(ligneSort(p, 'lueurs-feeriques')!.annonce).toBe('DD 11')
  })
  it('épingles par défaut : les sorts d’origine à jet en font partie', () => expect(epinglesParDefaut(drow(3))).toContain('sort:lueurs-feeriques'))
  it('Capacités : le lignage est listé', () => expect(JSON.stringify(listeCapacites(drow(1)))).toContain('Lignage elfique'))
})

describe('Valeur modifiée à la main (RM22, RM23)', () => {
  const ca = classeArmure(DEMIR).total
  it('Ajuster : s’ajoute et suit le calcul', () => {
    const p = poserAjustement(DEMIR, 'ca', { mode: 'ajuster', valeur: 1 })
    expect(classeArmure(p).total).toBe(ca + 1)
    const sansBouclier = { ...p, objets: p.objets.map((o) => (o.ref === 'bouclier' ? { ...o, place: 'sac' as const } : o)) }
    expect(classeArmure(sansBouclier).total).toBe(ca - 2 + 1)
  })
  it('Remplacer : fige la valeur', () => {
    const p = poserAjustement(DEMIR, 'ca', { mode: 'remplacer', valeur: 20 })
    const sansBouclier = { ...p, objets: p.objets.map((o) => (o.ref === 'bouclier' ? { ...o, place: 'sac' as const } : o)) }
    expect(classeArmure(sansBouclier).total).toBe(20)
  })
  it('Revenir au calcul', () => {
    const p = poserAjustement(poserAjustement(DEMIR, 'ca', { mode: 'ajuster', valeur: 1, raison: 'MJ' }), 'ca', null)
    expect(classeArmure(p).total).toBe(ca)
    expect(estModifie(p, 'ca')).toBe(false)
  })
  it('chaque clé est branchée', () => {
    const plus = (cle: string) => poserAjustement(DEMIR, cle, { mode: 'ajuster', valeur: 1 })
    expect(initiative(plus('initiative')).total).toBe(initiative(DEMIR).total + 1)
    expect(vitesse(plus('vitesse')).metres).toBe(vitesse(DEMIR).metres + 1)
    expect(pvMax(plus('pv-max'))).toBe(pvMax(DEMIR) + 1)
    expect(valeurs(plus('carac:for')).for).toBe(valeurs(DEMIR).for + 1)
    expect(sauvegardes(plus('sauvegarde:dex')).dex.bonus).toBe(sauvegardes(DEMIR).dex.bonus + 1)
    expect(competencesCalculees(plus('competence:perception')).find((c) => c.id === 'perception')!.bonus)
      .toBe(competencesCalculees(DEMIR).find((c) => c.id === 'perception')!.bonus + 1)
    expect(incantation(plus('dd-sorts')).dd).toBe(incantation(DEMIR).dd + 1)
    expect(incantation(plus('attaque-sorts')).attaque).toBe(incantation(DEMIR).attaque + 1)
  })
  it('le document reste valide', () => expect(Personnage.safeParse(poserAjustement(DEMIR, 'ca', { mode: 'remplacer', valeur: 20, raison: 'x' })).success).toBe(true))
})

describe('Objets magiques du SRD', () => {
  const om = objetsMagiques as ObjetMagique[]
  it('environ 250 objets, tous valides', () => {
    expect(om.length).toBeGreaterThan(240)
    for (const o of om) expect(ObjetMagique.safeParse(o).success, o.id).toBe(true)
  })
  it('chaque objet a son texte', () => { for (const o of om) expect((textesOM as Record<string, string>)[o.texte], o.id).toBeTruthy() })
  it('noms sans coupure', () => expect(om.filter((o) => /^[a-z]/.test(o.nom))).toEqual([]))
  const trouve = (id: string) => om.find((o) => o.id === id)!
  it('Arme +1 : +1 attaque et dégâts', () => expect(trouve('arme-1').magie).toEqual({ attaque: 1, degats: 1 }))
  it('Bouclier +2 : +2 CA', () => expect(trouve('bouclier-2')).toMatchObject({ type: 'bouclier', magie: { ca: 2 } }))
  it('Anneau de résistance : résistance au choix', () => expect(trouve('anneau-de-resistance').resistanceAuChoix).toBe(true))
  it('Projectile +1 : texte seul', () => expect(trouve('projectile-1').magie).toBeUndefined())

  const ajoute = (p: Personnage, o: Personnage['objets'][number]) => ({ ...p, objets: [...p.objets, o] })
  it('Masse +1 équipée : +1 à l’attaque et aux dégâts', () => {
    const p = ajoute(DEMIR, { id: 'm1', ref: 'masse-d-armes', nom: 'Masse d’armes +1', quantite: 1, place: 'equipe', poidsKg: 2, objetMagique: 'arme-1', magie: { attaque: 1, degats: 1 } })
    const sans = ligneArme({ ...p, objets: p.objets.map((o) => (o.id === 'm1' ? { ...o, magie: undefined } : o)) }, 'm1', arme('masse-d-armes')!)
    const avecM = ligneArme(p, 'm1', arme('masse-d-armes')!)
    expect(avecM.bonus).toBe(sans.bonus! + 1)
    expect(avecM.degats).toBe('1d6 + 2')
    expect(avecM.nom).toBe('Masse d’armes +1')
  })
  it('Cape de protection : +1 CA et +1 à tous les JS, seulement équipée', () => {
    const cape = { id: 'c1', ref: null, nom: 'Cape de protection', quantite: 1, place: 'equipe' as const, poidsKg: 0, objetMagique: 'cape-de-protection', magie: trouve('cape-de-protection').magie as Personnage['objets'][number]['magie'] }
    const p = ajoute(DEMIR, cape)
    expect(classeArmure(p).total).toBe(classeArmure(DEMIR).total + 1)
    for (const c of ['for', 'dex', 'con', 'int', 'sag', 'cha'] as const) expect(sauvegardes(p)[c].bonus).toBe(sauvegardes(DEMIR)[c].bonus + 1)
    const rangee = ajoute(DEMIR, { ...cape, place: 'sac' })
    expect(classeArmure(rangee).total).toBe(classeArmure(DEMIR).total)
  })
  it('résistance d’un objet équipé', () =>
    expect(resistances(ajoute(DEMIR, { id: 'a1', ref: null, nom: 'Anneau de résistance', quantite: 1, place: 'equipe', poidsKg: 0, magie: { resistances: ['feu'] } }))).toContain('feu'))
  it('prix, description et objet magique restent dans le document', () => {
    const p = ajoute(DEMIR, { id: 'x', ref: null, nom: 'Corde', quantite: 1, place: 'sac', poidsKg: 5, prix: '1 po', description: 'chanvre', objetMagique: 'corde-d-escalade' })
    expect(Personnage.parse(p).objets.at(-1)).toMatchObject({ prix: '1 po', description: 'chanvre', objetMagique: 'corde-d-escalade' })
  })
})

// Non-régression : de vrais exports de l'app, figés dans tests/exports/.
// Chaque lot doit continuer à les importer et à calculer exactement la même fiche.
// Pour en ajouter un : déposer le .json exporté depuis l'app dans tests/exports/.
import 'fake-indexeddb/auto'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Base } from '../src/donnees/base'
import { Depot } from '../src/donnees/depot'
import type { Personnage } from '../src/donnees/personnage'
import { competencesCalculees, perceptionPassive, sauvegardes, valeurs } from '../src/regles/caracteristiques'
import { attaques } from '../src/regles/combat'
import { classeArmure, initiative, pvMax } from '../src/regles/defense'
import { alertes, poids, vitesse } from '../src/regles/inventaire'
import { conduitDivin, desDeVie, optionsConduit } from '../src/regles/repos'
import { emplacements, incantation, preparation } from '../src/regles/sorts'

const DOSSIER = new URL('./exports/', import.meta.url)
const exports = readdirSync(DOSSIER).filter((f) => f.endsWith('.json') && !f.endsWith('.attendu.json'))

// Tout ce que l'app affiche à partir d'une fiche, sous une forme stable à comparer.
function ficheCalculee(p: Personnage) {
  const inc = incantation(p)
  return {
    nom: p.nom,
    pv: { ...p.pv, max: pvMax(p) },
    ca: classeArmure(p).total,
    initiative: initiative(p).total,
    vitesse: vitesse(p).metres,
    caracteristiques: valeurs(p),
    sauvegardes: Object.fromEntries(Object.entries(sauvegardes(p)).map(([c, s]) => [c, s.bonus])),
    competences: Object.fromEntries(competencesCalculees(p).map((c) => [c.id, c.bonus])),
    perceptionPassive: perceptionPassive(p),
    incantation: inc.lanceur ? { dd: inc.dd, attaque: inc.attaque } : null,
    emplacements: emplacements(p).map((e) => `${e.niveau}:${e.restants}/${e.total}`),
    preparation: preparation(p).affiche,
    // Lot 9 : seuls les champs d'avant le multiclassage (les nouveaux champs ne changent aucune valeur).
    conduitDivin: (({ total, restants }) => ({ total, restants }))(conduitDivin(p)),
    conduitOptions: optionsConduit(p, inc.dd, 3).map((o) => `${o.id} ${o.des ?? ''} ${o.resume ?? ''}`.trim()),
    desDeVie: (({ faces, total, restants, modCon }) => ({ faces, total, restants, modCon }))(desDeVie(p)),
    poids: poids(p),
    alertes: alertes(p).map((a) => a.id),
    combat: attaques(p).favoris.map((l) => `${l.nom} | ${l.badge} | ${l.annonce} | ${l.degats ?? ''} | ${l.sous}`),
  }
}

describe.each(exports)('Export réel %s', (fichier) => {
  it('s’importe, et la fiche calculée n’a pas changé', async () => {
    const depot = new Depot(new Base(`nr-${Math.random()}`))
    const r = await depot.importer(readFileSync(new URL(fichier, DOSSIER), 'utf8'))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    for (const id of r.ajoutes) {
      const p = (await depot.lire(id))!
      await expect(JSON.stringify(ficheCalculee(p), null, 2) + '\n').toMatchFileSnapshot(`./exports/${fichier.replace(/\.json$/, '')}.${p.nom}.attendu.json`)
    }
  })
})

it('Demir après une séance (export du 14/12) : les valeurs clés', async () => {
  const depot = new Depot(new Base(`nr-${Math.random()}`))
  const r = await depot.importer(readFileSync(new URL('demir-poc-2026-12-14.json', DOSSIER), 'utf8'))
  const p = (await depot.lire((r as { ajoutes: string[] }).ajoutes[0]))!
  const f = ficheCalculee(p)
  expect(f.pv).toEqual({ actuels: 10, temporaires: 0, max: 24 })
  expect(f.ca).toBe(18)
  expect(f.incantation).toEqual({ dd: 13, attaque: 5 })
  expect(f.emplacements).toEqual(['1:2/4', '2:2/2'])
  expect(f.preparation).toBe('11/11')
  expect(f.combat.map((l) => l.split(' | ')[0])).toEqual(['Javeline', 'Masse d’armes', 'Arme spirituelle', 'Bénédiction', 'Flamme sacrée', 'Injonction'])
})

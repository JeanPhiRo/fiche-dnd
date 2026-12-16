// AT v1.2 (sécurité) : aucun pack ne doit arriver sur GitHub. Le dépôt est public et un pack vient d'un livre protégé.
// Seul le mini-pack INVENTÉ des tests (tests/packs/) est permis. Ce test fait échouer la CI sinon.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('Garde-fou : aucun pack dans le dépôt', () => {
  it('aucun fichier .json suivi par git (hors tests/packs) n’est un pack', () => {
    const fichiers = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n')
      .filter((f) => f.endsWith('.json') && !f.startsWith('tests/packs/') && !f.startsWith('node_modules/'))
    const packs = fichiers.filter((f) => { try { return /"format"\s*:\s*"fiche-dnd-pack"/.test(readFileSync(f, 'utf8').slice(0, 2000)) } catch { return false } })
    expect(packs).toEqual([])
  })
  it('le seul pack des tests est le mini-pack inventé', () => {
    const p = JSON.parse(readFileSync('tests/packs/mini-pack.json', 'utf8'))
    expect(p.source).toContain('inventé')
  })
})

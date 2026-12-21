// Don « Guérisseur » (code relance-1-soins) : sur un dé de soins d'un sort, un 1 est relancé une fois.
import { describe, expect, it } from 'vitest'
import { lancerFormule, relancerLesUns } from '../src/regles/des'

const suite = (...v: number[]) => { let i = 0; return () => v[i++] }

describe('relance des 1 sur les dés de soins', () => {
  it('un 1 est relancé et on garde le nouveau résultat, même s’il est encore 1', () => {
    const r = relancerLesUns(lancerFormule('2d8+3', suite(1, 5)), suite(1))
    expect(r.des.map((d) => d.valeur)).toEqual([1, 5])
    expect(r.total).toBe(9)
    expect(r.relances).toEqual([{ avant: 1, apres: 1 }])
  })
  it('chaque 1 est relancé une seule fois, les autres dés ne bougent pas', () => {
    const r = relancerLesUns(lancerFormule('3d4+2', suite(1, 3, 1)), suite(4, 2))
    expect(r.des.map((d) => d.valeur)).toEqual([4, 3, 2])
    expect(r.total).toBe(11)
  })
  it('sans 1, rien ne change', () => {
    const r = relancerLesUns(lancerFormule('1d8', suite(6)), suite(8))
    expect(r.total).toBe(6)
    expect(r.relances).toEqual([])
  })
})

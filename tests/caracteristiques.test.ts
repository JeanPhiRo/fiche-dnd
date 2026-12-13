import { describe, expect, it } from 'vitest'
import { modificateur, signe } from '../src/regles/caracteristiques'

describe('Formules – modificateur', () => {
  it('suit (valeur − 10) ÷ 2 arrondi à l’inférieur (valeurs de Demir)', () => {
    expect(modificateur(13)).toBe(1) // FOR
    expect(modificateur(10)).toBe(0) // DEX
    expect(modificateur(14)).toBe(2) // CON
    expect(modificateur(8)).toBe(-1) // INT
    expect(modificateur(17)).toBe(3) // SAG
  })
  it('affiche le signe typographique', () => {
    expect(signe(3)).toBe('+3')
    expect(signe(-1)).toBe('−1')
  })
})

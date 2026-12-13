// Formules de base (analyse fonctionnelle, Règles métier) : modificateur d'une caractéristique.
export function modificateur(valeur: number): number {
  return Math.floor((valeur - 10) / 2)
}

export function signe(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`
}

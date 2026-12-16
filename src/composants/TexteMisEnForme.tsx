// Mise en forme légère des textes du référentiel (demande de JeanPhi, 2026-12-16) :
// **texte** = gras, et chaque passage en gras commence sur une nouvelle ligne (comme un intertitre),
// sauf au tout début du texte. Pas de HTML : le texte reste du texte.
import { Fragment, type ReactNode } from 'react'

export function misEnForme(texte: string): ReactNode {
  if (!texte.includes('**')) return texte
  const morceaux = texte.split(/\*\*(.+?)\*\*/s)
  return morceaux.map((m, i) => {
    if (i % 2 === 1) return <b key={i} className="intertitre">{m}</b>
    // Texte avant un gras : on retire l'espace de fin et on passe à la ligne (sauf en tête, ou déjà à la ligne).
    if (i < morceaux.length - 1) {
      const sansFin = m.replace(/[ \t]+$/, '')
      const aLaLigne = sansFin === '' || sansFin.endsWith('\n')
      return <Fragment key={i}>{aLaLigne ? sansFin : `${sansFin}\n`}</Fragment>
    }
    return <Fragment key={i}>{m}</Fragment>
  })
}

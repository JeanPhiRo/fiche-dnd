// Icônes au trait (1,5 px), reprises des maquettes.
const CHEMINS = {
  bouclier: <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />,
  parchemin: (
    <>
      <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" />
      <path d="M7 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2z" />
      <path d="M9 10h7M9 14h7" />
    </>
  ),
  etincelle: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M18 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </>
  ),
  sac: (
    <>
      <path d="M6 8h12l-1 12H7z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  plus: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  d20: (
    <>
      <path d="M12 2.5l8.5 5v9L12 21.5l-8.5-5v-9z" />
      <path d="M12 2.5L7.5 15h9z M3.5 7.5l4 7.5M20.5 7.5l-4 7.5M7.5 15L12 21.5 16.5 15" />
    </>
  ),
} as const

export type NomIcone = keyof typeof CHEMINS

export function Icone({ nom, taille = 22 }: { nom: NomIcone; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {CHEMINS[nom]}
    </svg>
  )
}

// Icônes au trait (1,5 px), reprises des maquettes.
const CHEMINS = {
  crayon: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  coche: <path d="M5 12.5l4.5 4.5L19 7.5" />,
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
  epee: (
    <>
      <path d="M14.5 4H20v5.5L9 20.5 3.5 15z" />
      <path d="M6 13l5 5M4 20l2-2" />
    </>
  ),
  flamme: <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z" />,
  moins: <path d="M5 12h14" />,
  ajout: <path d="M12 5v14M5 12h14" />,
  fermer: <path d="M6 6l12 12M18 6L6 18" />,
  retour: <path d="M15 5l-7 7 7 7" />,
  suite: <path d="M9 5l7 7-7 7" />,
  etoile: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  // Cadenas : sort toujours préparé (retour JeanPhi du 2026-12-19).
  cadenas: <><rect x="6" y="10.5" width="12" height="9" rx="2" /><path d="M9 10.5V8a3 3 0 0 1 6 0v2.5" /></>,
  lune: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  personnes: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.6 3.5 5.2" />
    </>
  ),
  reglages: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </>
  ),
  exporter: <path d="M12 15V3M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />,
  importer: <path d="M12 3v12M7 10l5 5 5-5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />,
  alerte: (
    <>
      <path d="M12 3.5L21.5 20h-19z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </>
  ),
  // Retour JeanPhi du 2026-12-19 : « Équiper » = une main qui tient un objet (proposition 2).
  main: (
    <>
      <rect x="8.5" y="3" width="7" height="6.5" rx="1" />
      <path d="M8.5 6h7" />
      <path d="M3 13.5h3.5l3 2h4.5a1.5 1.5 0 0 1 0 3H10" />
      <path d="M3 20.5h10l6.6-4.4a1.6 1.6 0 0 0-1.9-2.6L14 16" />
    </>
  ),
  // « Ranger dans le sac » = une besace à cordon (proposition C).
  besace: (
    <>
      <path d="M9.5 8.5C6 10.5 4.5 14 4.5 16.5a4.5 4.5 0 0 0 4.5 4.5h6a4.5 4.5 0 0 0 4.5-4.5c0-2.5-1.5-6-5-8" />
      <path d="M9.5 8.5 8 4h8l-1.5 4.5" />
      <path d="M8.5 8.5h7" />
      <path d="M15.5 8.5c1.5.5 2 2 1.5 3" />
    </>
  ),
  epingle: <path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" />,
  livre: (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9.5 10.5l2 2 3.5-4" />
    </>
  ),
  objet: (
    <>
      <path d="M4 8l8-4 8 4v8l-8 4-8-4z" />
      <path d="M4 8l8 4 8-4M12 12v8" />
    </>
  ),
  coeur: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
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

import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import { usePerso } from '../etat/magasin'
import { useVersBio } from '../etat/navigation'
import { usePortrait } from './usePortrait'
import { libelleEspece, libelleHistorique } from '../regles/identite'
import { classes as refClasses, NOMS_CLASSES, sousClasses as refSousClasses } from '../referentiel'
import { monteeProposee, seuilXp } from '../regles/progression'
import { niveauTotal } from '../regles/caracteristiques'

const nb = (n: number) => n.toLocaleString('fr-BE')
const nomClasse = (id: string) => refClasses[id]?.nom ?? NOMS_CLASSES[id] ?? id
const nomSousClasse = (id: string) => refSousClasses[id]?.nom ?? id
const FeuilleXP = lazy(() => import('../ecrans/fiche/FeuilleXP'))
const LanceurLibre = lazy(() => import('./LanceurLibre'))

// Ouvre la feuille Expérience (niveau, XP, montée) depuis n'importe quel écran.
export function useFeuilleXP() {
  const [ouverte, setOuverte] = useState(false)
  const feuille = ouverte && <Suspense fallback={null}><FeuilleXP onFermer={() => setOuverte(false)} /></Suspense>
  return { ouvrir: () => setOuverte(true), feuille }
}

export function EnTete({ droite }: { droite?: ReactNode }) {
  const p = usePerso()
  const [de, setDe] = useState(false)
  const xp = useFeuilleXP()
  // RM5 : la montée n'est jamais automatique ; une pastille or la signale quand l'XP atteint le seuil.
  const proposee = monteeProposee(p)
  const niv = niveauTotal(p)
  const portrait = usePortrait(p.portrait)
  const versBio = useVersBio()
  const xpActuel = p.progression === 'jalons' ? 'Jalons' : `${nb(p.xp)} XP`
  const xpSeuil = p.progression !== 'jalons' && niv < 20 ? `sur ${nb(seuilXp(niv + 1))}` : null
  // Retour JeanPhi du 2026-12-18 : même en-tête sur tous les écrans. 1re ligne : portrait, nom, cadre XP (ouvre la
  // feuille Niveau et la montée), lanceur de dés. 2e ligne, toute la largeur : espèce · classe niveau · sous-classe · historique.
  const classes = p.niveaux.map((n) => [`${nomClasse(n.classe)} ${n.niveau}`, n.sousClasse ? nomSousClasse(n.sousClasse) : ''].filter(Boolean).join(' · ')).join(' / ')
  const identite = [libelleEspece(p), classes, libelleHistorique(p)].filter(Boolean).join(' · ')
  return (
    <header className="entete">
      {versBio
        ? <button className="avatar" aria-label="Notes et bio" onClick={versBio}>{portrait ? <img src={portrait} alt="" /> : p.nom[0]}</button>
        : <div className="avatar" aria-hidden="true">{portrait ? <img src={portrait} alt="" /> : p.nom[0]}</div>}
      <div>
        <h1>{p.nom}</h1>
      </div>
      <button className={`niveau-bloc${proposee ? ' proposee' : ''}`} onClick={xp.ouvrir}>
        <span className="niveau-xp-chiffre">{xpActuel}</span>
        {xpSeuil && <span className="niveau-xp">{xpSeuil}</span>}
        {proposee && <span className="sr-only">, niveau {niv + 1} disponible</span>}
        {proposee && <span className="pastille-montee" aria-hidden="true" />}
      </button>
      {droite ?? <button className="rond" aria-label="Lanceur de dés" onClick={() => setDe(true)}><Icone nom="d20" /></button>}
      <p className="entete-identite">{identite}</p>
      {xp.feuille}
      {de && <Suspense fallback={null}><LanceurLibre onFermer={() => setDe(false)} /></Suspense>}
    </header>
  )
}

// Retour JeanPhi du 2026-12-20 : dans la création, l'en-tête reste en haut avec ce qu'on lui passe dans `fixe`
// (étapes, bouton d'action). Sa hauteur est publiée dans --haut-fixe pour que les défilements ne passent pas dessous.
function EnTeteFixe({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const maj = () => document.documentElement.style.setProperty('--haut-fixe', `${el.offsetHeight}px`)
    maj()
    const o = new ResizeObserver(maj)
    o.observe(el)
    return () => { o.disconnect(); document.documentElement.style.removeProperty('--haut-fixe') }
  }, [])
  return <div className="entete-fixe" ref={ref}>{children}</div>
}

export function SousEcran({ titre, sousTitre, onRetour, perso, avantFixe, fixe, children }: { titre?: string; sousTitre?: string; onRetour?: () => void; perso?: boolean; avantFixe?: ReactNode; fixe?: ReactNode; children: ReactNode }) {
  // Retour JeanPhi du 2026-12-19 : les écrans ouverts depuis le menu Plus n'ont pas de bouton retour (l'onglet Plus y ramène).
  // Retour JeanPhi du 2026-12-19 : les écrans du personnage (Repos, Notes et bio, Journal, Compagnons) gardent
  // l'en-tête habituel, avec le titre de l'écran en dessous. Mes personnages, Mes contenus et Réglages n'en ont pas.
  if (perso) return (
    <>
      <EnTete />
      {titre && <div className="titre-ecran">
        {onRetour && <button className="rond" aria-label="Retour" onClick={onRetour}><Icone nom="retour" /></button>}
        <div><h2>{titre}</h2>{sousTitre && <p className="doux">{sousTitre}</p>}</div>
      </div>}
      <main className="contenu">{children}</main>
    </>
  )
  const entete = (
    <header className="entete">
      {onRetour && <button className="rond" aria-label="Retour" onClick={onRetour}><Icone nom="retour" /></button>}
      <div><h1>{titre ?? ''}</h1></div>
    </header>
  )
  return (
    <>
      {/* Retour JeanPhi du 2026-12-21 : au défilement, le titre et `avantFixe` partent ; seule la bande `fixe` (boutons et dessous) reste. */}
      {entete}
      {avantFixe && <div className="avant-fixe">{avantFixe}</div>}
      {fixe && <EnTeteFixe><div className="entete-fixe-suite">{fixe}</div></EnTeteFixe>}
      <main className="contenu">{children}</main>
    </>
  )
}

// Lot 5 (maquette 7) : l'écran Capacités. Chaque ligne s'ouvre sur ce que l'app fait pour toi,
// puis le texte du SRD. Les capacités à utilisations limitées gardent leurs pastilles et « Utiliser ».
import { lazy, Suspense, useEffect, useState } from 'react'
import { Carte, Feuille, Ligne } from '../../../composants/ui'
import { EnTete } from '../../../composants/EnTete'
import { TexteRegle } from '../../../composants/TexteRegle'
import { usePerso } from '../../../etat/magasin'
import { chargerEquipement } from '../../../referentiel'
import { CATEGORIES_ARMES } from '../../../regles/categories-armes'
import { listeCapacites, type Capacite } from '../../../regles/liste-capacites'
const FeuilleCapacite = lazy(() => import('../../combat/FeuilleCapacite').then((m) => ({ default: m.FeuilleCapacite })))

const MOTS: Record<string, string> = { ...CATEGORIES_ARMES, legere: 'légères', intermediaire: 'intermédiaires', lourde: 'lourdes', bouclier: 'boucliers' }

// Retour JeanPhi du 2026-12-19 : Capacités devient un onglet de la barre du bas, avec l'en-tête commun.
export default function Capacites() {
  const p = usePerso()
  const [ouverte, setOuverte] = useState<Capacite | null>(null)
  const [noms, setNoms] = useState<Map<string, string>>(new Map())
  useEffect(() => { void chargerEquipement().then((c) => setNoms(new Map(c.map((o) => [o.id, o.nom])))) }, [])
  // Les identifiants (« guerre », « boite-de-jeux ») deviennent des mots.
  const lisible = (t: string) => t.split(', ').map((x) => MOTS[x] ?? noms.get(x) ?? x).join(', ')
  const groupes = listeCapacites(p)
  return (
    <>
      <EnTete />
      <main className="contenu pile">
        <p className="doux">Tout ce que {p.nom} sait faire. Touche une ligne pour lire la règle et voir ce que je fais pour toi.</p>
        {groupes.map((g) => (
          <Carte key={g.titre} titre={g.titre}>
            {g.capacites.map((c) => (
              <Ligne key={c.id} titre={<>{c.nom}{c.option && <span className="doux"> : {c.option}</span>}</>}
                sous={c.applique.length ? lisible(c.applique[0]) : 'À appliquer toi-même, à la table'}
                onClick={c.texte || c.applique.length > 1 || c.ressource ? () => setOuverte(c) : undefined} />
            ))}
          </Carte>
        ))}
      </main>
      {ouverte?.ressource
        ? <Suspense fallback={null}><FeuilleCapacite id={ouverte.ressource} onFermer={() => setOuverte(null)} /></Suspense>
        : ouverte && (
          <Feuille titre={ouverte.nom} sousTitre={[ouverte.option, ouverte.niveau ? `niveau ${ouverte.niveau}` : ''].filter(Boolean).join(' · ') || undefined} onFermer={() => setOuverte(null)}>
            <div className="carte-creuse">
              <b>Ce que je fais pour toi</b>
              {ouverte.applique.length ? <ul>{ouverte.applique.map((x) => <li key={x}>{lisible(x)}</li>)}</ul>
                : <p className="doux">Rien à calculer : lis la règle et applique-la à la table.</p>}
            </div>
            {ouverte.texte && <TexteRegle famille={ouverte.texte.famille} regle={{ cle: ouverte.texte.cle }} />}
          </Feuille>
        )}
    </>
  )
}

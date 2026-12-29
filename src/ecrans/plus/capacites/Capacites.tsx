// Lot 5 (maquette 7) : l'écran Capacités. Chaque ligne s'ouvre sur ce que l'app fait pour toi,
// puis le texte du SRD. Les capacités à utilisations limitées gardent leurs pastilles et « Utiliser ».
import { lazy, Suspense, useEffect, useState } from 'react'
import { Bouton, Carte, Feuille, Ligne } from '../../../composants/ui'
import { EnTete } from '../../../composants/EnTete'
import { BlocChoix, LienAjout, PuceChoix } from '../../../composants/formulaires'
import { TexteRegle } from '../../../composants/TexteRegle'
import { useModifier, usePerso } from '../../../etat/magasin'
import { chargerEquipement, langues } from '../../../referentiel'
import { CATEGORIES_ARMES } from '../../../regles/categories-armes'
import { langueAChoisir, languesConnues, languesDeRoublard } from '../../../regles/effets'
import { listeCapacites, type Capacite } from '../../../regles/liste-capacites'
const FeuilleCapacite = lazy(() => import('../../combat/FeuilleCapacite').then((m) => ({ default: m.FeuilleCapacite })))

const MOTS: Record<string, string> = { ...CATEGORIES_ARMES, legere: 'légères', intermediaire: 'intermédiaires', lourde: 'lourdes', bouclier: 'boucliers' }

// Roublard créé avant ce choix, ou pris en multiclassage : sa langue de plus se choisit ici, une seule fois.
function FeuilleLangue({ onFermer }: { onFermer: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [choisie, setChoisie] = useState<string | null>(null)
  const connues = languesConnues(p)
  const nom = (id: string) => langues.find((l) => l.id === id)?.nom ?? id
  const valider = () => { modifier((q) => (langueAChoisir(q) ? { ...q, origine: { ...q.origine, langues: [...q.origine.langues, choisie!] } } : q)); onFermer() }
  return (
    <Feuille titre="Langue de roublard" onFermer={onFermer} pied={<Bouton variante="plein" large desactive={!choisie} onClick={valider}>Ajouter cette langue</Bouton>}>
      <BlocChoix titre="Une langue de plus" choisis={choisie ? 1 : 0} max={1} aide="En plus de l’argot des voleurs, que tu connais déjà. Une langue rare est permise.">
        {languesDeRoublard().filter((x) => !connues.includes(x)).sort((x, y) => nom(x).localeCompare(nom(y), 'fr')).map((x) => (
          <PuceChoix key={x} libelle={nom(x)} etat={choisie === x ? 'cochee' : 'libre'} onClick={() => setChoisie(x)} />
        ))}
      </BlocChoix>
    </Feuille>
  )
}

// Retour JeanPhi du 2026-12-19 : Capacités devient un onglet de la barre du bas, avec l'en-tête commun.
export default function Capacites() {
  const p = usePerso()
  const [ouverte, setOuverte] = useState<Capacite | null>(null)
  const [langue, setLangue] = useState(false)
  const [noms, setNoms] = useState<Map<string, string>>(new Map())
  useEffect(() => { void chargerEquipement().then((c) => setNoms(new Map(c.map((o) => [o.id, o.nom])))) }, [])
  // Les identifiants (« guerre », « boite-de-jeux ») deviennent des mots.
  const lisible = (t: string) => t.split(', ').map((x) => MOTS[x] ?? noms.get(x) ?? x).join(', ')
  const groupes = listeCapacites(p)
  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {groupes.map((g) => (
          <Carte key={g.titre} titre={g.titre}>
            {g.capacites.map((c) => (
              <Ligne key={c.id} titre={<>{c.nom}{c.option && <span className="doux"> : {c.option}</span>}</>}
                sous={c.applique.length ? lisible(c.applique[0]) : 'À appliquer toi-même, à la table'}
                onClick={c.texte || c.applique.length > 1 || c.ressource ? () => setOuverte(c) : undefined} />
            ))}
            {g.titre === 'Maîtrises' && langueAChoisir(p) && <LienAjout libelle="Choisir ma langue de roublard" onClick={() => setLangue(true)} />}
          </Carte>
        ))}
      </main>
      {langue && <FeuilleLangue onFermer={() => setLangue(false)} />}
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

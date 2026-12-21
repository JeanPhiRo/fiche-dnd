// Feuilles des lignes de la carte Ressources (décision JeanPhi du 15/12) : la règle, ce que ça donne
// chez ce personnage, et « Utiliser ». Les pastilles ne se touchent pas : elles bougent seulement par
// Utiliser et par les repos. Juste après un usage, « Annuler » reste proposé quelques secondes.
import { useEffect, useState } from 'react'
import { Bouton, Compteur, Feuille, Pastilles, type Fermer } from '../../composants/ui'
import { EtoileInspiration } from '../../composants/jeu'
import { TexteRegle } from '../../composants/TexteRegle'
import { lancer, noterLancer, useModifier, usePerso } from '../../etat/magasin'
import type { Personnage } from '../../donnees/personnage'
import { codeActif, type Ressource } from '../../regles/effets'
import { ressources, utiliserRessource, type Usage } from '../../regles/repos'
import { RAPPEL, rechargeTexte } from '../../regles/capacites'
import { budgetRestauration, convertirEmplacement, creationsPossibles, creerEmplacement, POINTS, restaurationMagique } from '../../regles/sorcellerie'
import { emplacements } from '../../regles/sorts'

const DUREE_ANNULER = 8000

// Ce qu'un usage peut changer, gardé pour pouvoir revenir en arrière.
type Avant = Pick<Personnage, 'ressources' | 'pv' | 'inspiration' | 'modes' | 'concentration' | 'emplacementsDepenses' | 'emplacementsCrees'>
export function useAnnuler() {
  const modifier = useModifier()
  const [avant, setAvant] = useState<Avant | null>(null)
  useEffect(() => {
    if (!avant) return
    const t = setTimeout(() => setAvant(null), DUREE_ANNULER)
    return () => clearTimeout(t)
  }, [avant])
  return {
    retenir: (p: Personnage) => setAvant({ ressources: p.ressources, pv: p.pv, inspiration: p.inspiration, modes: p.modes, concentration: p.concentration, emplacementsDepenses: p.emplacementsDepenses, emplacementsCrees: p.emplacementsCrees }),
    possible: avant !== null,
    annuler: () => { if (avant) modifier((q) => ({ ...q, ...avant })); setAvant(null) },
    oublier: () => setAvant(null),
  }
}

export function LienAnnuler({ a, texte = 'Annuler' }: { a: ReturnType<typeof useAnnuler>; texte?: string }) {
  return a.possible ? <button className="lien" onClick={a.annuler}>{texte}</button> : null
}

function regleDe(p: Personnage, r: Ressource) {
  if (r.source.type === 'classe' && r.source.classe) return { famille: 'classes' as const, cle: `${r.source.classe}:${r.id}` }
  // Retour JeanPhi du 2026-12-21 : une ressource de sous-classe (Prêtre de guerre) montre aussi son texte.
  if (r.source.type === 'sous-classe') { const sc = p.niveaux.find((n) => n.classe === r.source.classe)?.sousClasse; if (sc) return { famille: 'classes' as const, cle: `${sc}:${r.id}` } }
  if (r.source.type === 'espece') return { famille: 'origines' as const, cle: `${p.origine.espece}:${r.id}` }
  return null
}

export function FeuilleCapacite({ id, onFermer }: Fermer & { id: string }) {
  const p = usePerso()
  const modifier = useModifier()
  const a = useAnnuler()
  const [usage, setUsage] = useState<Usage | null>(null)
  const [nombre, setNombre] = useState(1)
  const r = ressources(p).find((x) => x.id === id)
  if (!r) return null
  // Lot 8a : grande réserve (Imposition des mains) : on choisit combien de points dépenser.
  const reserve = r.total > 10 || id === POINTS
  const n = Math.min(nombre, r.restants)
  const regle = regleDe(p, r)
  const utiliser = () => {
    const u = utiliserRessource(p, id, lancer, reserve ? n : 1)
    if (!u) return
    if (u.soins) noterLancer(`${r.nom} : 1d10 + ${u.soins.fixe}`, u.soins.des, u.soins.total)
    a.retenir(p)
    setUsage(u)
    modifier(() => u.perso)
  }
  const annuler = () => { a.annuler(); setUsage(null) }
  return (
    <Feuille titre={r.nom} sousTitre={`${r.restants} sur ${r.total} · ${rechargeTexte(r)}`} onFermer={onFermer}>
      <div className="champ-ligne"><span className="etiquette">Utilisations</span><Pastilles libelle={r.nom} total={r.total} restants={r.restants} /></div>
      {RAPPEL[id] && <p>{RAPPEL[id](p).long}</p>}
      {id === 'restauration-magique' ? <RestaurationMagique disponible={r.restants > 0} a={a} /> : id === 'rage' && p.modes?.includes('rage')
        ? <Bouton variante="contour" large onClick={() => modifier((q) => ({ ...q, modes: (q.modes ?? []).filter((m) => m !== 'rage') }))}>Mettre fin à la rage</Bouton>
        : <>
          {reserve && r.restants > 0 && <Compteur libelle="Points à dépenser" valeur={n} min={1} max={r.restants} onChange={setNombre} />}
          <Bouton variante="plein" large desactive={r.restants === 0} onClick={utiliser}>{id === 'rage' ? 'Entrer en rage' : reserve ? `Utiliser ${n}` : 'Utiliser'}</Bouton>
        </>}
      {a.possible && usage && (
        <p className="resultat-usage">
          {usage.soins
            ? <>1d10 ({usage.soins.des[0]}) + {usage.soins.fixe} = <b>{usage.soins.total} PV</b> : {usage.soins.avant} → {usage.soins.apres}. </>
            : id === 'rage' ? <>Te voilà en rage. </> : reserve ? <>{p.ressources[id] !== undefined ? `${r.restants} points restants. ` : ''}</> : <>Une utilisation dépensée. </>}
          <button className="lien" onClick={annuler}>Annuler</button>
        </p>
      )}
      {r.restants === 0 && !a.possible && <p className="doux">Plus d’utilisation : {r.recharge === 'repos-court' || r.reposCourt ? 'repos court ou long' : 'repos long'}.</p>}
      {id === POINTS && <Sorcellerie a={a} />}
      {regle && <TexteRegle famille={regle.famille} regle={{ cle: regle.cle }} />}
    </Feuille>
  )
}

// Lot 8b (reco validée) : la conversion points ↔ emplacements se fait dans la feuille des points de sorcellerie.
function Sorcellerie({ a }: { a: ReturnType<typeof useAnnuler> }) {
  const p = usePerso()
  const modifier = useModifier()
  const [fait, setFait] = useState<string | null>(null)
  const appliquer = (q: Personnage | null, texte: string) => { if (!q) return; a.retenir(p); modifier(() => q); setFait(texte) }
  const pts = ressources(p).find((x) => x.id === POINTS)!
  const creables = creationsPossibles(p)
  const convertibles = emplacements(p).filter((e) => e.restants > 0)
  return (
    <div className="pile">
      <h3 className="sous-titre">Créer un emplacement</h3>
      <div className="puces-choix">
        {creables.map((c) => (
          <button key={c.niveau} className="puce-choix" disabled={!c.possible} onClick={() => appliquer(creerEmplacement(p, c.niveau), `Emplacement du niveau ${c.niveau} créé (${c.cout} points).`)}>
            Niv. {c.niveau} · {c.cout} pts
          </button>
        ))}
      </div>
      <h3 className="sous-titre">Convertir un emplacement en points</h3>
      {convertibles.length ? (
        <div className="puces-choix">
          {convertibles.map((e) => (
            <button key={e.niveau} className="puce-choix" disabled={pts.restants >= pts.total} onClick={() => appliquer(convertirEmplacement(p, e.niveau), `Emplacement du niveau ${e.niveau} converti en ${e.niveau} point${e.niveau > 1 ? 's' : ''}.`)}>
              Niv. {e.niveau} → +{e.niveau} pts
            </button>
          ))}
        </div>
      ) : <p className="doux">Aucun emplacement disponible.</p>}
      {pts.restants >= pts.total && convertibles.length > 0 && <p className="doux">Ta réserve est pleine : rien à convertir.</p>}
      {a.possible && fait && <p className="resultat-usage">{fait} <LienAnnuler a={a} /></p>}
      <p className="doux">Les emplacements créés disparaissent au repos long.</p>
    </div>
  )
}

// Restauration magique : on choisit les emplacements dépensés à récupérer (somme des niveaux ≤ budget, aucun du 6e niveau ou plus).
function RestaurationMagique({ disponible, a }: { disponible: boolean; a: ReturnType<typeof useAnnuler> }) {
  const p = usePerso()
  const modifier = useModifier()
  const [choix, setChoix] = useState<Record<number, number>>({})
  const budget = budgetRestauration(p)
  const somme = Object.entries(choix).reduce((s, [n, k]) => s + Number(n) * k, 0)
  const depenses = emplacements(p).filter((e) => e.niveau < 6 && e.total > e.restants)
  const recuperer = () => {
    const q = restaurationMagique(p, choix)
    const u = q && utiliserRessource(q, 'restauration-magique', lancer)
    if (!u) return
    a.retenir(p)
    modifier(() => u.perso)
    setChoix({})
  }
  if (a.possible) return <p className="resultat-usage">Emplacements récupérés. <LienAnnuler a={a} /></p>
  if (!disponible) return null
  if (!depenses.length) return <p className="doux">Aucun emplacement dépensé à récupérer.</p>
  return (
    <>
      <p className="doux">Choisis les emplacements à récupérer : {somme} niveau{somme > 1 ? 'x' : ''} sur {budget} au plus.</p>
      {depenses.map((e) => (
        <Compteur key={e.niveau} libelle={`Niveau ${e.niveau}`} valeur={choix[e.niveau] ?? 0} min={0}
          max={Math.min(e.total - e.restants, (choix[e.niveau] ?? 0) + Math.floor((budget - somme) / e.niveau))}
          onChange={(k) => setChoix((c) => ({ ...c, [e.niveau]: k }))} />
      ))}
      <Bouton variante="plein" large desactive={somme === 0} onClick={recuperer}>Récupérer ces emplacements</Bouton>
    </>
  )
}

// Inspiration héroïque : pour tout personnage. C'est le MJ qui la donne (d'où le seul ajout manuel
// de la carte) ; un humain (Ingénieux) la récupère en plus à chaque repos long. Jamais plus d'une.
export function FeuilleInspiration({ onFermer }: Fermer) {
  const p = usePerso()
  const modifier = useModifier()
  const a = useAnnuler()
  const changer = (inspiration: boolean) => { a.retenir(p); modifier((q) => ({ ...q, inspiration })) }
  return (
    <Feuille titre="Inspiration héroïque" sousTitre={p.inspiration ? 'Disponible' : 'Pas disponible'} onFermer={onFermer}>
      <div className="champ-ligne"><span className="etiquette">{p.inspiration ? 'Tu l’as' : 'Tu ne l’as pas'}</span><EtoileInspiration disponible={p.inspiration} /></div>
      <p>Dépense-la juste après un jet de d20 (attaque, sauvegarde, compétence) pour le relancer, et garde le nouveau résultat. Tu n’en as jamais plus d’une.</p>
      {p.inspiration
        ? <Bouton variante="plein" large onClick={() => changer(false)}>Utiliser</Bouton>
        : <Bouton variante="contour" large onClick={() => changer(true)}>Le MJ me l’a donnée</Bouton>}
      {a.possible && <p className="resultat-usage">{p.inspiration ? 'Inspiration ajoutée. ' : 'Inspiration dépensée. '}<LienAnnuler a={a} /></p>}
      <p className="doux">Le MJ te la donne pour un beau moment de jeu.{codeActif(p, 'inspiration-repos-long') ? ' Humain, Ingénieux : tu la récupères aussi à chaque repos long.' : ''}</p>
    </Feuille>
  )
}

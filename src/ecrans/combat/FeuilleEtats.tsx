// Lot 5 (maquettes 14a à 14c) : ajouter un état ou de l'épuisement, lire un état, le retirer.
// Chargé à la demande, avec le texte du glossaire du SRD.
import { useEffect, useState } from 'react'
import { Bouton, Calcul, Compteur, Feuille, Ligne, type Fermer } from '../../composants/ui'
import { useModifier, usePerso } from '../../etat/magasin'
import { chargerEtats, sort as sortRef, type EtatSrd } from '../../referentiel'
import { appliquerEtat, ceQueLAppFait, etatsInclus, EPUISEMENT_MORTEL, nomEtat, NOMS_ETATS, retirerEtat } from '../../regles/etats'
import { formatMetres } from '../../regles/inventaire'
import { misEnForme } from '../../composants/TexteMisEnForme'

function useEtats() {
  const [etats, setEtats] = useState<EtatSrd[]>([])
  useEffect(() => { void chargerEtats().then(setEtats) }, [])
  return etats
}

// 14b : la liste des états, et l'épuisement de 0 à 6.
export function FeuilleAjouterEtat({ onFermer }: Fermer) {
  const p = usePerso()
  const modifier = useModifier()
  const ids = Object.keys(NOMS_ETATS).sort((a, b) => NOMS_ETATS[a].localeCompare(NOMS_ETATS[b], 'fr'))
  const inclus = etatsInclus(p)
  return (
    <Feuille titre="États" sousTitre="Ce que le MJ t’annonce : touche pour l’ajouter" onFermer={onFermer}>
      <Ligne titre="Épuisement" sous={p.epuisement ? `Niveau ${p.epuisement} : −${2 * p.epuisement} aux d20, −${formatMetres(1.5 * p.epuisement)} de vitesse` : 'Aucun'}
        droite={<Compteur libelle="Niveau d’épuisement" valeur={p.epuisement} min={0} max={EPUISEMENT_MORTEL} onChange={(v) => modifier((q) => ({ ...q, epuisement: v }))} />} />
      <div className="puces-choix espace-haut">
        {ids.map((id) => {
          const actif = p.etats.includes(id)
          const par = inclus[id]
          if (par) return (
            <button key={id} className="puce-choix puce-cochee puce-incluse" aria-pressed disabled>
              {NOMS_ETATS[id]} <small>inclus par {par.map(nomEtat).join(', ')}</small>
            </button>
          )
          return (
            <button key={id} className={`puce-choix ${actif ? 'puce-cochee' : 'puce-libre'}`} aria-pressed={actif}
              onClick={() => modifier((q) => (actif ? retirerEtat(q, id) : appliquerEtat(q, id)))}>{NOMS_ETATS[id]}</button>
          )
        })}
      </div>
      <p className="doux">Touche un état sur l’écran Combat pour lire sa règle.</p>
    </Feuille>
  )
}

// 14c : un état, son texte, ce que l'app en fait, et « Retirer ».
export function FeuilleEtat({ id, onFermer }: Fermer & { id: string }) {
  const modifier = useModifier()
  const p = usePerso()
  const etats = useEtats()
  const epuisement = id === 'epuisement'
  const texte = etats.find((e) => e.id === id)?.texte
  const par = etatsInclus(p)[id]
  const applique = epuisement
    ? [`−${2 * p.epuisement} à tous tes jets de d20 (attaques, tests, sauvegardes)`, `Vitesse réduite de ${formatMetres(1.5 * p.epuisement)}`, 'Un repos long retire un niveau']
    : ceQueLAppFait(id)
  return (
    <Feuille titre={epuisement ? `Épuisement ${p.epuisement}` : NOMS_ETATS[id] ?? id} onFermer={onFermer}
      pied={epuisement
        ? <Compteur libelle="Niveau d’épuisement" valeur={p.epuisement} min={0} max={EPUISEMENT_MORTEL} onChange={(v) => modifier((q) => ({ ...q, epuisement: v }))} />
        : par ? <p className="doux">Inclus par {par.map(nomEtat).join(', ')} : il partira avec {par.length > 1 ? 'eux' : 'lui'}.</p>
        : <Bouton variante="contour" large onClick={() => { modifier((q) => retirerEtat(q, id)); onFermer() }}>Retirer « {NOMS_ETATS[id]} »</Bouton>}>
      <div className="carte-creuse">
        <b>Ce que je fais pour toi</b>
        {applique.length ? <ul>{applique.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="doux">Rien à calculer : lis le texte ci-dessous et applique-le à la table.</p>}
      </div>
      <div className="texte-regle">{texte !== undefined ? misEnForme(texte) : <span className="doux">Chargement…</span>}</div>
    </Feuille>
  )
}

// Retour JeanPhi du 2026-12-18 : la puce « Concentration » ouvre sa feuille : la règle, le sort d'origine, et « Arrêter ».
// Texte du glossaire du SRD 5.2.1 FR (CC-BY-4.0), intertitres au format « **Nom :** ».
const TEXTE_CONCENTRATION = 'Certains sorts et effets nécessitent la Concentration pour rester actifs, comme stipulé dans leur description. Si son créateur perd sa Concentration, l’effet prend fin. Si l’effet affiche une durée maximale, son descriptif indique combien de temps son créateur peut se concentrer sur lui : jusqu’à 1 minute, 1 heure, ou autre durée. Le créateur peut rompre volontairement sa Concentration à tout moment (pas d’action requise). Les facteurs ci-après brisent la Concentration. **Autre effet nécessitant la Concentration :** Vous perdez la Concentration sur un effet dès l’instant où vous commencez à lancer un sort nécessitant la Concentration ou activez un autre effet qui la requiert. **Dégâts :** Si vous subissez des dégâts, vous devez réussir un jet de sauvegarde de Constitution pour maintenir votre Concentration. Le DD est égal à 10 ou à la moitié des dégâts subis (arrondir à l’inférieur), le nombre le plus élevé étant retenu, jusqu’à un DD maximal de 30. **Neutralisé ou mort :** Votre Concentration prend fin si vous subissez l’état Neutralisé ou si vous mourez.'

export function FeuilleConcentration({ onFermer }: Fermer) {
  const p = usePerso()
  const modifier = useModifier()
  const s = p.concentration ? sortRef(p.concentration) : null
  return (
    <Feuille titre="Concentration" sousTitre={s ? `Sur le sort ${s.nom}` : 'Aucun sort en cours'} onFermer={onFermer}
      pied={s ? <Bouton variante="contour" large onClick={() => { modifier((q) => ({ ...q, concentration: null })); onFermer() }}>Arrêter la concentration</Bouton> : undefined}>
      {s && (
        <Calcul lignes={[
          { libelle: 'Origine', valeur: `${s.nom} (${s.niveau === 0 ? 'sort mineur' : `sort de niveau ${s.niveau}`})`, texte: true },
          { libelle: 'Durée', valeur: s.duree, texte: true },
        ]} />
      )}
      <div className="carte-creuse">
        <b>Ce que je fais pour toi</b>
        <ul>
          <li>Quand tu subis des dégâts, je te rappelle le jet de sauvegarde de Constitution et son DD</li>
          <li>Si tu lances un autre sort à concentration, il remplace celui-ci</li>
          <li>Je l’arrête si tu tombes à 0 PV ou subis un état qui te neutralise</li>
        </ul>
      </div>
      <div className="texte-regle">{misEnForme(TEXTE_CONCENTRATION)}</div>
    </Feuille>
  )
}

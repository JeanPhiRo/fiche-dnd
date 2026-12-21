// Lot 6a : notes et bio du personnage ouvert (histoire, apparence, alignement, taille) et son portrait.
// Retour JeanPhi du 2026-12-19 : on enregistre avec le bouton en bas de l'écran (plus d'enregistrement à chaque lettre).
import './journal.css'
import { useState } from 'react'
import { SousEcran } from '../../../composants/EnTete'
import { Bouton, Carte, Feuille } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { ChoixPortrait } from '../../../composants/Portrait'
import { AideAlignement } from '../../../composants/AideAlignement'
import { annoncer } from '../../../composants/annonce'
import { useModifier, usePerso } from '../../../etat/magasin'
import { ALIGNEMENTS } from '../../../regles/journal'

type Brouillon = { nom: string; portrait?: string; alignement: string; taille: string; apparence: string; histoire: string }

export default function Bio() {
  const p = usePerso()
  const modifier = useModifier()
  const depart = (): Brouillon => ({ nom: p.nom, portrait: p.portrait, alignement: p.identite.alignement, taille: p.identite.taille ?? '', apparence: p.identite.apparence, histoire: p.identite.histoire })
  const [b, setB] = useState<Brouillon>(depart)
  const [enregistre, setEnregistre] = useState(false)
  const [grand, setGrand] = useState(false)
  const maj = (x: Partial<Brouillon>) => { setB((v) => ({ ...v, ...x })); setEnregistre(false) }
  const change = JSON.stringify(b) !== JSON.stringify(depart())
  const enregistrer = () => {
    modifier((q) => ({ ...q, nom: b.nom.trim(), portrait: b.portrait, identite: { ...q.identite, alignement: b.alignement, taille: b.taille.trim(), apparence: b.apparence, histoire: b.histoire } }))
    setEnregistre(true)
    annoncer('Notes et bio enregistrées')
  }
  return (
    <SousEcran perso>
      <div className="pile">
        <Carte titre="Portrait">
          <ChoixPortrait id={b.portrait} nom={b.nom} onChange={(portrait) => maj({ portrait })} />
        </Carte>
        <Carte titre="Identité" className="formulaire-bio">
          <Champ libelle="Nom" valeur={b.nom} onChange={(nom) => maj({ nom })} erreur={b.nom.trim() ? undefined : 'Le nom ne peut pas être vide.'} />
          <ListeDeroulante libelle="Alignement" valeur={b.alignement}
            options={[{ id: '', libelle: 'Pas encore choisi' }, ...ALIGNEMENTS.map((a) => ({ id: a, libelle: a }))]} onChange={(alignement) => maj({ alignement })} />
          <AideAlignement choisi={b.alignement} />
          <Champ libelle="Taille" valeur={b.taille} onChange={(taille) => maj({ taille })} exemple="1,78 m" />
          <Champ libelle="Apparence" long valeur={b.apparence} onChange={(apparence) => maj({ apparence })} exemple="Cheveux, yeux, signes particuliers…" />
        </Carte>
        <Carte titre="Histoire et notes" className="formulaire-bio">
          <Champ libelle="Histoire, personnalité, liens, secrets…" long valeur={b.histoire} onChange={(histoire) => maj({ histoire })} />
          {/* Retour JeanPhi du 2026-12-21 : ouvrir le texte en grand pour le lire (et l'écrire) plus facilement. */}
          <button className="lien" onClick={() => setGrand(true)}>Ouvrir en grand</button>
        </Carte>
        {grand && (
          <Feuille titre="Histoire et notes" onFermer={() => setGrand(false)} pied={<Bouton variante="plein" large onClick={() => setGrand(false)}>Fermer</Bouton>}>
            <textarea className="texte-en-grand" aria-label="Histoire, personnalité, liens, secrets…" value={b.histoire} onChange={(e) => maj({ histoire: e.target.value })} />
          </Feuille>
        )}
        <Bouton variante="plein" large desactive={!b.nom.trim() || (!change && !enregistre)} onClick={enregistrer}>
          {enregistre && !change ? 'Enregistré ✓' : 'Enregistrer'}
        </Bouton>
      </div>
    </SousEcran>
  )
}

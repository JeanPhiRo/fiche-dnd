// Lot 6a : notes et bio du personnage ouvert (histoire, apparence, alignement) et son portrait.
import './journal.css'
import { useState } from 'react'
import { SousEcran } from '../../../composants/EnTete'
import { Carte } from '../../../composants/ui'
import { Champ, ListeDeroulante } from '../../../composants/formulaires'
import { ChoixPortrait } from '../../../composants/Portrait'
import { useModifier, usePerso } from '../../../etat/magasin'
import { ALIGNEMENTS } from '../../../regles/journal'

export default function Bio({ retour }: { retour: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [nom, setNom] = useState(p.nom)
  const id = (x: Partial<typeof p.identite>) => modifier((q) => ({ ...q, identite: { ...q.identite, ...x } }))
  return (
    <SousEcran perso titre="Notes et bio" onRetour={retour}>
      <div className="pile">
        <Carte titre="Portrait">
          <ChoixPortrait id={p.portrait} nom={p.nom} onChange={(portrait) => modifier((q) => ({ ...q, portrait }))} />
          <p className="doux">Facultatif. L’image est réduite et reste dans ton téléphone ; elle part avec l’export du personnage.</p>
        </Carte>
        <Carte titre="Identité">
          <Champ libelle="Nom" valeur={nom} onChange={(v) => { setNom(v); if (v.trim()) modifier((q) => ({ ...q, nom: v.trim() })) }} erreur={nom.trim() ? undefined : 'Le nom ne peut pas être vide.'} />
          <ListeDeroulante libelle="Alignement" valeur={p.identite.alignement}
            options={[{ id: '', libelle: 'Pas encore choisi' }, ...ALIGNEMENTS.map((a) => ({ id: a, libelle: a }))]} onChange={(alignement) => id({ alignement })} />
          <Champ libelle="Apparence" long valeur={p.identite.apparence} onChange={(apparence) => id({ apparence })} exemple="Cheveux, yeux, signes particuliers…" />
        </Carte>
        <Carte titre="Histoire et notes">
          <Champ libelle="Histoire, personnalité, liens, secrets…" long valeur={p.identite.histoire} onChange={(histoire) => id({ histoire })}
            aide="Enregistré tout seul. Pour dicter, utilise le micro du clavier." />
        </Carte>
      </div>
    </SousEcran>
  )
}

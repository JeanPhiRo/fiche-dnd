// Détail magique d'un objet du sac (chargé à la demande) : propriétés en clair et texte de l'objet du SRD.
import type { Personnage } from '../../donnees/personnage'
import type { Carac } from '../../referentiel/schemas'
import { NOM_CARAC, signe } from '../../regles/caracteristiques'
import { useTexte } from '../../composants/TexteRegle'
import { misEnForme } from '../../composants/TexteMisEnForme'

type Objet = Personnage['objets'][number]

export default function DetailMagique({ o }: { o: Objet }) {
  return <>{o.magie && <ProprietesMagiques o={o} />}{o.objetMagique && <TexteObjetMagique id={o.objetMagique} />}</>
}

// Ce que les propriétés magiques changent, en clair (elles ne comptent que si l'objet est équipé).
export function ProprietesMagiques({ o }: { o: Objet }) {
  const m = o.magie!
  const sv = Object.entries(m.sauvegardes ?? {}).filter(([, n]) => n) as [Carac, number][]
  const memes = sv.length === 6 && sv.every(([, n]) => n === sv[0][1])
  const lignes = [
    m.attaque ? `${signe(m.attaque)} à l’attaque` : '', m.degats ? `${signe(m.degats)} aux dégâts` : '', m.ca ? `${signe(m.ca)} à la CA` : '',
    memes ? `${signe(sv[0][1])} à tous les jets de sauvegarde` : sv.map(([c, n]) => `${signe(n)} aux JS de ${NOM_CARAC[c]}`).join(', '),
    ...(m.degatsEnPlus ?? []).map((d) => `+ ${d.de} dégâts de ${d.type}`),
    m.resistances?.length ? `Résistance : ${m.resistances.join(', ')}` : '',
  ].filter(Boolean)
  return (
    <div className="carte-creuse carte-arcane">
      <b>Propriétés magiques</b>{o.place !== 'equipe' && <span className="doux"> · comptées quand il est équipé</span>}
      <ul>{lignes.map((l) => <li key={l}>{l}</li>)}</ul>
    </div>
  )
}

export function TexteObjetMagique({ id }: { id: string }) {
  const t = useTexte('objets-magiques', id)
  return <div className="texte-regle">{t === undefined ? 'Chargement du texte…' : misEnForme(t)}</div>
}

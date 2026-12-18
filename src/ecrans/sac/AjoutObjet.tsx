// Ajouter un objet : recherche dans le SRD (armes, armures, outils, matériel, objets magiques) ou objet libre.
// Les catalogues (équipement, objets magiques) se chargent à l'ouverture de la feuille.
import { useEffect, useState } from 'react'
import { Bouton, Feuille, Ligne } from '../../composants/ui'
import { useModifier } from '../../etat/magasin'
import { armes, armures, chargerEquipement, chargerObjetsMagiques } from '../../referentiel'
import type { Objet as ObjetSrd, ObjetMagique } from '../../referentiel/schemas'
import type { Personnage } from '../../donnees/personnage'
import { formatKg } from '../../regles/inventaire'
import { rangerObjet } from '../../regles/combat'
import { EditeurObjet, type Depart } from './EditeurObjet'

type Objet = Personnage['objets'][number]
const kg = (t: string) => Number(t.replace(',', '.').replace(/[^\d.]/g, '')) || 0
const CATEGORIE: Record<string, string> = { legere: 'Armure légère', intermediaire: 'Armure intermédiaire', lourde: 'Armure lourde', bouclier: 'Bouclier' }
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function FeuilleAjout({ onFermer, place = 'sac' }: { onFermer: () => void; place?: 'equipe' | 'sac' }) {
  const modifier = useModifier()
  const [q, setQ] = useState('')
  const [editeur, setEditeur] = useState<Depart | null>(null)
  const [catalogue, setCatalogue] = useState<ObjetSrd[]>([])
  const [magiques, setMagiques] = useState<ObjetMagique[]>([])
  useEffect(() => { void chargerEquipement().then(setCatalogue); void chargerObjetsMagiques().then(setMagiques) }, [])

  type Trouve = { id: string; nom: string; sous: string; poids?: number; magique?: ObjetMagique }
  const trouve: Trouve[] = [
    ...armes.map((a) => ({ id: a.id, nom: a.nom, sous: `Arme · ${a.degats.de} ${a.degats.type}`, poids: kg(a.poids) })),
    ...armures.map((a) => ({ id: a.id, nom: a.nom, sous: `${CATEGORIE[a.categorie]} · ${a.categorie === 'bouclier' ? `+${a.ca}` : `CA ${a.ca}`}`, poids: kg(a.poids) })),
    ...catalogue.flatMap((o) => (o.type === 'monture' ? [] : [{ id: o.id, nom: o.nom, sous: o.type === 'outil' ? 'Outil' : o.contenu ? 'Paquetage (ajouté en un seul objet)' : 'Matériel', poids: o.poidsKg ?? 0 }])),
    ...magiques.map((m) => ({ id: `om:${m.id}`, nom: m.nom, sous: `Objet magique · ${m.categorie}${m.harmonisation ? ' · harmonisation' : ''}`, magique: m })),
  ].filter((x) => q.length > 1 && norm(x.nom).includes(norm(q))).slice(0, 15)

  const ajouter = (o: Omit<Objet, 'id' | 'quantite' | 'place'>) => {
    const id = `o_${crypto.randomUUID().slice(0, 8)}`
    // Ajoutée depuis « Équipé », une arme est équipée, donc épinglée.
    modifier((p) => rangerObjet({ ...p, objets: [...p.objets, { ...o, id, quantite: 1, place }] }, id, place))
    onFermer()
  }

  if (editeur) return <EditeurObjet depart={editeur} onFermer={() => setEditeur(null)} onFini={onFermer} />

  return (
    <Feuille titre="Ajouter un objet" sousTitre="Armes, armures, matériel et objets magiques du SRD, ou un objet libre" onFermer={onFermer}>
      <input className="saisie" placeholder="Chercher : épée, corde, cape de protection…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher dans le SRD" autoFocus />
      {trouve.map((x) => (
        <Ligne key={x.id} titre={x.nom} sous={x.sous} icone={x.magique ? 'etincelle' : undefined}
          droite={x.magique ? <small>Régler</small> : <small>{formatKg(x.poids ?? 0)}</small>}
          onClick={() => (x.magique ? setEditeur({ magique: x.magique }) : ajouter({ ref: x.id, nom: x.nom, poidsKg: x.poids ?? 0 }))} />
      ))}
      {q.length > 1 && trouve.length === 0 && <p className="doux">Rien dans le SRD. Crée-le en objet libre.</p>}
      <Bouton large icone="ajout" onClick={() => setEditeur({ libre: true })}>Créer un objet libre</Bouton>
      <p className="doux">Un objet libre peut être une arme ou une armure (avec une base du SRD) et porter des propriétés magiques.</p>
    </Feuille>
  )
}

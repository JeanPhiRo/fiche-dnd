// Lot 6b : Mes contenus et packs privés (CU11, CU15, RM41 à RM45).
// Les packs viennent d'un fichier importé ; Mes contenus sont créés ici. Les deux rejoignent le référentiel.
import '../journal/journal.css'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Bouton, Carte, Feuille } from '../../../composants/ui'
import { SousEcran } from '../../../composants/EnTete'
import { garderEnPlace } from '../../../composants/defilement'
import { depot } from '../../../etat/magasin'
import type { ContenuLibre, PackStocke, TypeContenu } from '../../../donnees/depot'
import { sousClasses, historiques, especes, dons, sort as sortRef, type Contenus } from '../../../referentiel'
import { fusionner, oublier } from '../../../referentiel/fusion'
import { idsDuPack, lirePack, resumePack, type Pack } from '../../../donnees/pack'

const Editeur = lazy(() => Promise.all([import('./Editeurs'), import('../../../referentiel').then((r) => r.chargerClasses())]).then(([m]) => m))

export const TYPES: { id: TypeContenu; un: string; plusieurs: string }[] = [
  { id: 'historique', un: 'un historique', plusieurs: 'Historiques' },
  { id: 'espece', un: 'une espèce', plusieurs: 'Espèces' },
  { id: 'sousClasse', un: 'une sous-classe', plusieurs: 'Sous-classes' },
  { id: 'sort', un: 'un sort', plusieurs: 'Sorts' },
  { id: 'don', un: 'un don', plusieurs: 'Dons' },
]
const LISTE: Record<TypeContenu, keyof Contenus> = { historique: 'historiques', espece: 'especes', sousClasse: 'sousClasses', sort: 'sorts', don: 'dons' }

// Un élément du référentiel (pack), à copier dans Mes contenus pour le modifier (RM43).
function elementDe(type: TypeContenu, id: string): { id: string; nom: string } | undefined {
  const t = { historique: historiques, espece: especes, sousClasse: sousClasses, don: dons } as Record<string, Record<string, { id: string; nom: string }>>
  return type === 'sort' ? sortRef(id) : t[type]?.[id]
}

export default function MesContenus({ retour }: { retour: () => void }) {
  const [packs, setPacks] = useState<PackStocke[]>([])
  const [contenus, setContenus] = useState<ContenuLibre[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [aImporter, setAImporter] = useState<Pack | null>(null)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [edite, setEdite] = useState<{ type: TypeContenu; contenu?: ContenuLibre } | null>(null)
  const fichier = useRef<HTMLInputElement>(null)
  const relire = async () => { setPacks(await depot.packs()); setContenus(await depot.contenus()) }
  useEffect(() => { void relire() }, [])

  const importer = async (p: Pack) => {
    const ancien = packs.find((x) => x.id === p.id)
    if (ancien) oublier(idsDuPack(ancien))
    await depot.ajouterPack(p as PackStocke)
    fusionner(p.contenus, p.textes, 'pack')
    setAImporter(null)
    setMessage(`${p.nom} ${ancien ? `mis à jour (version ${p.version})` : 'ajouté'} : ${resumePack(p)}.`)
    await relire()
  }
  const retirer = async (p: PackStocke) => {
    const r = await depot.retirerPack(p.id)
    if (!r.ok) return setMessage(`Impossible de retirer « ${p.nom} » : utilisé par ${r.utilisateurs.join(', ')}.`)
    const ailleurs = new Set(packs.filter((x) => x.id !== p.id).flatMap((x) => idsDuPack(x)))
    oublier(idsDuPack(p).filter((i) => !ailleurs.has(i)))
    setMessage(`« ${p.nom} » retiré.`)
    await relire()
  }
  const copier = async (type: TypeContenu, id: string) => {
    const el = elementDe(type, id)
    if (!el) return
    setEdite({ type, contenu: { id: '', type, copieDe: id, element: structuredClone(el) as ContenuLibre['element'] } })
  }

  return (
    <SousEcran titre="Mes contenus" onRetour={retour}>
      <div className="pile">
        <Carte titre="Packs">
          <p className="doux">Un pack ajoute les contenus de ton livre (domaines, sorts, historiques, espèces, dons). Il reste sur ce téléphone.</p>
          {packs.map((p) => (
            <div key={p.id} className="bloc-pack">
              <button className="ligne ligne-compagnon" onClick={(e) => garderEnPlace(e.currentTarget, false, () => setOuvert(ouvert === p.id ? null : p.id))} aria-expanded={ouvert === p.id}>
                <span><b>{p.nom}</b><small>Version {p.version}{p.partiel ? ' · en partie (venu avec un personnage importé)' : ''} · {resumePack(p)}</small></span>
              </button>
              {ouvert === p.id && (
                <div className="pile">
                  {TYPES.map((t) => {
                    const l = (p.contenus[LISTE[t.id]] ?? []) as { id: string; nom: string }[]
                    return l.length ? (
                      <div key={t.id}>
                        <p className="etiquette">{t.plusieurs}</p>
                        <ul className="liste-pack">{[...l].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((x) => (
                          <li key={x.id}><span>{x.nom}</span><button className="ajout-lien" onClick={() => void copier(t.id, x.id)}>Copier dans Mes contenus</button></li>
                        ))}</ul>
                      </div>
                    ) : null
                  })}
                  <Bouton icone="moins" onClick={() => void retirer(p)}>Retirer ce pack</Bouton>
                </div>
              )}
            </div>
          ))}
          <Bouton variante="plein" large icone="importer" onClick={() => fichier.current?.click()}>Importer un pack (.json)</Bouton>
          <input ref={fichier} type="file" accept=".json,application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            const r = lirePack(await f.text())
            if (!r.ok) return setMessage(r.erreur)
            setAImporter(r.pack)
          }} />
          {message && <p className="ok" role="status">{message}</p>}
        </Carte>

        {TYPES.map((t) => {
          const l = contenus.filter((c) => c.type === t.id).sort((a, b) => a.element.nom.localeCompare(b.element.nom, 'fr'))
          return (
            <Carte key={t.id} titre={t.plusieurs}>
              {l.map((c) => (
                <button key={c.id} className="ligne ligne-compagnon" onClick={() => setEdite({ type: t.id, contenu: c })}>
                  <span><b>{c.element.nom}</b><small>Créé par toi · touche pour modifier</small></span>
                </button>
              ))}
              <button className="ajout-lien" onClick={() => setEdite({ type: t.id })}>Créer {t.un}</button>
            </Carte>
          )
        })}
      </div>

      {aImporter && (
        <Feuille titre={aImporter.nom} sousTitre={`Version ${aImporter.version}`} onFermer={() => setAImporter(null)}
          pied={<Bouton variante="plein" large onClick={() => void importer(aImporter)}>{packs.some((x) => x.id === aImporter.id) ? 'Mettre à jour le pack' : 'Ajouter le pack'}</Bouton>}>
          <p>Ce pack apporte : {resumePack(aImporter)}.</p>
          {packs.some((x) => x.id === aImporter.id) && <p className="doux">Il remplace la version déjà présente. Tes personnages gardent leurs choix.</p>}
          <p className="doux">Ses éléments apparaîtront dans la création, la montée de niveau et l’écran Sorts, avec le badge « Pack ».</p>
        </Feuille>
      )}
      {edite && (
        <Suspense fallback={null}>
          <Editeur type={edite.type} contenu={edite.contenu} onFermer={() => setEdite(null)} onFini={async (msg) => { setEdite(null); setMessage(msg); await relire() }} />
        </Suspense>
      )}
    </SousEcran>
  )
}


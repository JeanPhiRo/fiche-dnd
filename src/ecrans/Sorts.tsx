import { useState } from 'react'
import { Bouton, Carte, Feuille, Ligne, Segmente } from '../composants/ui'
import { Epingle } from './Epingle'
import { useModifier, usePerso } from '../etat/magasin'
import { sort as sortRef } from '../referentiel'
import type { Sort } from '../referentiel/schemas'
import { signe } from '../regles/caracteristiques'
import { basculerPreparation, cout, effetSort, emplacements, estPrepare, incantation, preparation, sortsDeClasse } from '../regles/sorts'
import { EnTete } from './EnTete'
import { FeuilleSort } from './feuilles'

const SOURCE: Record<string, string> = { domaine: 'Vie', don: 'Initié' }
const libelleCout = (t: string) => ({ action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', autre: t })[cout(t)]

export function Sorts() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [preparer, setPreparer] = useState(false)
  const [niveauVu, setNiveauVu] = useState(0)
  const inc = incantation(p)
  const prep = preparation(p)
  const conc = p.concentration ? sortRef(p.concentration) : null
  const niveauMax = emplacements(p).length

  // Chaque niveau : d'abord les sorts préparés (marqués), puis le reste de la liste de clerc, en retrait.
  type Entree = { r: Sort; source?: string; prepare: boolean }
  const connus: Entree[] = p.sorts.filter((s) => s.prepare).map((s) => ({ r: sortRef(s.ref)!, source: s.source, prepare: true })).filter((x) => x.r)
  const autres: Entree[] = sortsDeClasse(p).filter((s) => !estPrepare(p, s.id)).map((r) => ({ r, prepare: false }))
  const parNom = (a: Entree, b: Entree) => a.r.nom.localeCompare(b.r.nom, 'fr')
  const groupes = Array.from({ length: niveauMax + 1 }, (_, n) => [
    ...connus.filter((x) => x.r.niveau === n).sort(parNom),
    ...autres.filter((x) => x.r.niveau === n).sort(parNom),
  ])

  const ligne = ({ r, source, prepare }: Entree) => {
    const e = effetSort(p, r)
    const droite = r.calcul.type === 'sauvegarde' ? `DD ${inc.dd}` : r.calcul.type === 'attaque' ? signe(inc.attaque) : e.soins ?? null
    const sous2 = r.calcul.type === 'sauvegarde' ? `JS ${r.calcul.carac![0].toUpperCase()}${r.calcul.carac!.slice(1)}` : e.degats ?? (e.soins ? 'soins' : '')
    return (
      <div key={r.id} className={`avec-epingle ${prepare ? 'sort-prepare' : 'sort-non-prepare'}`}>
        <Ligne onClick={() => setOuvert(r.id)} icone={r.calcul.degats ? 'flamme' : r.calcul.soins ? 'coeur' : 'etincelle'} cout={cout(r.incantation)}
          titre={<><span>{r.niveau > 0 && <span className={`marque marque-texte${prepare ? ' plein' : ''}`} aria-label={prepare ? 'préparé' : 'non préparé'} />}{r.nom}</span>
            {source && SOURCE[source] && <span className="doux">({SOURCE[source]})</span>}{p.concentration === r.id && <span className="badge badge-arcane">en cours</span>}</>}
          sous={[libelleCout(r.incantation), r.portee, r.concentration ? 'concentration' : '', source === 'don' && r.niveau > 0 ? '1 fois gratuit' : ''].filter(Boolean).join(' · ')}
          droite={droite ? <><span className="chiffre-m">{droite}</span>{sous2 && <small>{sous2}</small>}</> : undefined} />
        {prepare ? <Epingle id={`sort:${r.id}`} nom={r.nom} /> : <span className="place-epingle" aria-hidden="true" />}
      </div>
    )
  }

  const candidats = sortsDeClasse(p).filter((s) => !p.sorts.some((x) => x.ref === s.id && x.toujours))
    .sort((a, b) => a.niveau - b.niveau || a.nom.localeCompare(b.nom, 'fr'))
  const [refus, setRefus] = useState<string | null>(null)
  const basculer = (id: string) => {
    const r = basculerPreparation(p, id)
    if (r.ok) { modifier(() => r.perso); setRefus(null) } else setRefus(r.raison)
  }
  const ouvrirPreparation = () => modifier((q) => ({ ...q, preparationOuverte: true }))

  return (
    <>
      <EnTete sous={`Sagesse · DD ${inc.dd} · attaque ${signe(inc.attaque)}`}
        droite={<Bouton onClick={() => { setRefus(null); setPreparer(true) }}>Préparés <span className="chiffre-m">{prep.prepares}/{prep.limite}</span></Bouton>} />
      <main className="contenu pile">
        {conc && (
          <div className="bandeau-arcane">
            <span><b>Concentration</b> · {conc.nom}</span>
            <button className="lien" onClick={() => modifier((q) => ({ ...q, concentration: null }))}>Arrêter</button>
          </div>
        )}
        <Segmente libelle="Niveau des sorts" valeur={String(niveauVu)} onChange={(v) => setNiveauVu(Number(v))}
          options={groupes.map((_, n) => ({ id: String(n), libelle: n === 0 ? 'Mineurs' : `Niv. ${n}` }))} />
        {groupes.map((g, n) => n === niveauVu && (
          <Carte key={n} titre={n === 0 ? 'Sorts mineurs' : `Niveau ${n}`} droite={n === 0 ? 'Illimités' : `${g.filter((x) => x.prepare).length} préparés · ${emplacements(p)[n - 1].restants}/${emplacements(p)[n - 1].total} emplacements`}>
            {g.map(ligne)}
          </Carte>
        ))}
        <p className="legende"><span className="marque plein" /> Préparé <span className="marque" /> Non préparé</p>
        <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
      </main>
      {ouvert && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
      {preparer && (
        <Feuille titre="Préparer mes sorts" sousTitre={`${prep.prepares} sur ${prep.limite} · les sorts de domaine et d’Initié sont toujours préparés et ne comptent pas`} onFermer={() => setPreparer(false)}
          pied={<Bouton variante="plein" large onClick={() => setPreparer(false)}>Terminé</Bouton>}>
          {!p.preparationOuverte ? (
            <div className="info-ligne">
              <span>Tu pourras changer tes sorts préparés après ton prochain repos long.
                <button className="lien" onClick={ouvrirPreparation}>Le MJ l’autorise : changer quand même</button></span>
            </div>
          ) : <p className="doux">La liste se fige quand tu lances ton premier sort avec un emplacement, jusqu’au prochain repos long.</p>}
          {refus && <p className="erreur" role="status">{refus}</p>}
          {prep.depassement && <p className="erreur">Tu as préparé {prep.prepares - prep.limite} sort{prep.prepares - prep.limite > 1 ? 's' : ''} de trop.</p>}
          {candidats.map((s) => {
            const on = estPrepare(p, s.id)
            return (
              <label key={s.id} className={`case${!p.preparationOuverte ? ' verrouille' : ''}`}>
                <input type="checkbox" checked={on} disabled={!p.preparationOuverte} onChange={() => basculer(s.id)} />
                <span><b>{s.nom}</b><small>Niveau {s.niveau} · {libelleCout(s.incantation)} · {s.portee}{s.concentration ? ' · concentration' : ''}</small></span>
              </label>
            )
          })}
        </Feuille>
      )}
    </>
  )
}

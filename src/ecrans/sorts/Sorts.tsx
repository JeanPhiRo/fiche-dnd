import { useState } from 'react'
import { Carte, Ligne, Segmente } from '../../composants/ui'
import { Epingle } from '../../composants/Epingle'
import { useModifier, usePerso } from '../../etat/magasin'
import { sort as sortRef } from '../../referentiel'
import type { Sort } from '../../referentiel/schemas'
import { NOM_CARAC, signe } from '../../regles/caracteristiques'
import { cout, effetSort, emplacements, estLanceur, estPrepare, incantation, preparation, sortsDeClasse } from '../../regles/sorts'
import { EnTete } from '../../composants/EnTete'
import { FeuilleSort } from './FeuilleSort'

const SOURCE: Record<string, string> = { domaine: 'Vie', don: 'Initié' }
const libelleCout = (t: string) => ({ action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', autre: t })[cout(t)]

export function Sorts() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<string | null>(null)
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

  if (!estLanceur(p))
    return (
      <>
        <EnTete sous="Sorts" />
        <main className="contenu pile">
          <Carte><p className="doux">Ce personnage ne lance pas de sorts.</p></Carte>
        </main>
      </>
    )

  return (
    <>
      <EnTete sous={`${NOM_CARAC[inc.carac]} · DD ${inc.dd} · attaque ${signe(inc.attaque)}`}
        droite={<span className={`compteur-prepares${prep.depassement ? ' trop' : ''}`} aria-label={`Sorts préparés : ${prep.affiche}`}>Préparés <span className="chiffre-m">{prep.affiche}</span></span>} />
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
    </>
  )
}

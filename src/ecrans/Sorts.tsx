import { useState } from 'react'
import { Bouton, Carte, Feuille, Ligne } from '../composants/ui'
import { useModifier, usePerso } from '../etat/magasin'
import { sorts as tousLesSorts, sort as sortRef } from '../referentiel'
import type { Sort } from '../referentiel/schemas'
import { signe } from '../regles/caracteristiques'
import { cout, effetSort, emplacements, incantation, preparation } from '../regles/sorts'
import { EnTete } from './EnTete'
import { FeuilleSort } from './feuilles'

const SOURCE: Record<string, string> = { domaine: 'Vie', don: 'Initié' }
const libelleCout = (t: string) => ({ action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', autre: t })[cout(t)]

export function Sorts() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [preparer, setPreparer] = useState(false)
  const inc = incantation(p)
  const prep = preparation(p)
  const conc = p.concentration ? sortRef(p.concentration) : null
  const niveauMax = emplacements(p).length

  const lignes = p.sorts.filter((s) => s.prepare).map((s) => ({ s, r: sortRef(s.ref)! })).filter((x) => x.r)
  const groupes = Array.from({ length: niveauMax + 1 }, (_, n) => lignes.filter((x) => x.r.niveau === n).sort((a, b) => a.r.nom.localeCompare(b.r.nom, 'fr')))

  const ligne = ({ s, r }: { s: (typeof p.sorts)[number]; r: Sort }) => {
    const e = effetSort(p, r)
    const droite = r.calcul.type === 'sauvegarde' ? `DD ${inc.dd}` : r.calcul.type === 'attaque' ? signe(inc.attaque) : e.soins ?? null
    const sous2 = r.calcul.type === 'sauvegarde' ? `JS ${r.calcul.carac![0].toUpperCase()}${r.calcul.carac!.slice(1)}` : e.degats ?? (e.soins ? 'soins' : '')
    return (
      <Ligne key={s.ref} onClick={() => setOuvert(s.ref)} icone={r.calcul.degats ? 'flamme' : r.calcul.soins ? 'coeur' : 'etincelle'} cout={cout(r.incantation)}
        titre={<>{r.nom}{SOURCE[s.source] && <span className="doux">({SOURCE[s.source]})</span>}{p.concentration === s.ref && <span className="badge badge-arcane">en cours</span>}</>}
        sous={[libelleCout(r.incantation), r.portee, r.concentration ? 'concentration' : '', s.source === 'don' && r.niveau > 0 ? '1 fois gratuit' : ''].filter(Boolean).join(' · ')}
        droite={droite ? <><span className="chiffre-m">{droite}</span>{sous2 && <small>{sous2}</small>}</> : undefined} />
    )
  }

  // Liste de préparation : sorts de clerc jusqu'au niveau d'emplacement le plus haut, sauf ceux toujours préparés.
  const toujours = new Set(p.sorts.filter((s) => s.toujours).map((s) => s.ref))
  const candidats = tousLesSorts.filter((s) => s.classes.includes('Clerc') && s.niveau >= 1 && s.niveau <= niveauMax && !toujours.has(s.id))
    .sort((a, b) => a.niveau - b.niveau || a.nom.localeCompare(b.nom, 'fr'))
  const estPrepare = (id: string) => p.sorts.some((s) => s.ref === id && s.prepare)
  const basculer = (id: string) => modifier((q) => {
    const deja = q.sorts.some((s) => s.ref === id)
    return { ...q, sorts: deja ? q.sorts.filter((s) => s.ref !== id) : [...q.sorts, { ref: id, prepare: true, source: 'classe', toujours: false }] }
  })

  return (
    <>
      <EnTete sous={`Sagesse · DD ${inc.dd} · attaque ${signe(inc.attaque)}`}
        droite={<Bouton onClick={() => setPreparer(true)}>Préparer <span className="chiffre-m">{prep.prepares}/{prep.limite}</span></Bouton>} />
      <main className="contenu pile">
        {conc && (
          <div className="bandeau-arcane">
            <span><b>Concentration</b> · {conc.nom}</span>
            <button className="lien" onClick={() => modifier((q) => ({ ...q, concentration: null }))}>Arrêter</button>
          </div>
        )}
        {groupes.map((g, n) => g.length > 0 && (
          <Carte key={n} titre={n === 0 ? 'Sorts mineurs' : `Niveau ${n}`} droite={n === 0 ? 'Illimités' : `${emplacements(p)[n - 1].restants} / ${emplacements(p)[n - 1].total} emplacements`}>
            {g.map(ligne)}
          </Carte>
        ))}
        <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
      </main>
      {ouvert && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
      {preparer && (
        <Feuille titre="Préparer mes sorts" sousTitre={`${prep.prepares} sur ${prep.limite} · les sorts de domaine et d’Initié ne comptent pas`} onFermer={() => setPreparer(false)}
          pied={<Bouton variante="plein" large onClick={() => setPreparer(false)}>Terminé</Bouton>}>
          {prep.depassement && <p className="erreur">Tu as préparé {prep.prepares - prep.limite} sort{prep.prepares - prep.limite > 1 ? 's' : ''} de trop.</p>}
          {candidats.map((s) => {
            const on = estPrepare(s.id)
            return (
              <label key={s.id} className="case">
                <input type="checkbox" checked={on} disabled={!on && prep.prepares >= prep.limite} onChange={() => basculer(s.id)} />
                <span><b>{s.nom}</b><small>Niveau {s.niveau} · {libelleCout(s.incantation)} · {s.portee}{s.concentration ? ' · concentration' : ''}</small></span>
              </label>
            )
          })}
          <p className="doux">Tu peux changer tes sorts préparés après un repos long.</p>
        </Feuille>
      )}
    </>
  )
}

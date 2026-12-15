import { useState } from 'react'
import { Calcul, Carte, Feuille, Ligne, Segmente } from '../../composants/ui'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { Icone } from '../../composants/Icone'
import { estModifie } from '../../regles/effets'
import { Epingle } from '../../composants/Epingle'
import { useModifier, usePerso } from '../../etat/magasin'
import { sort as sortRef } from '../../referentiel'
import type { Sort } from '../../referentiel/schemas'
import { maitriseDe, NOM_CARAC, signe } from '../../regles/caracteristiques'
import { CARACS_ORIGINE, choisirCaracOrigine, cout, effetSort, emplacements, estLanceur, estPrepare, incantation, incantationOrigine, incantationPour, preparation, sortsDeClasse, sortsDOrigine } from '../../regles/sorts'
import type { Carac } from '../../referentiel/schemas'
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
  type Entree = { r: Sort; etiquette?: string; gratuit?: boolean; prepare: boolean }
  const origine = sortsDOrigine(p)
  const deOrigine = (ref: string) => origine.find((o) => o.ref === ref)
  const connus: Entree[] = [
    ...p.sorts.filter((s) => s.prepare).map((s) => ({ r: sortRef(s.ref)!, etiquette: SOURCE[s.source], gratuit: deOrigine(s.ref)?.gratuit, prepare: true })),
    ...origine.filter((o) => !p.sorts.some((s) => s.ref === o.ref)).map((o) => ({ r: sortRef(o.ref)!, etiquette: o.nomSource, gratuit: o.gratuit, prepare: true })),
  ].filter((x) => x.r)
  const autres: Entree[] = sortsDeClasse(p).filter((s) => !estPrepare(p, s.id)).map((r) => ({ r, prepare: false }))
  const parNom = (a: Entree, b: Entree) => a.r.nom.localeCompare(b.r.nom, 'fr')
  const groupes = Array.from({ length: niveauMax + 1 }, (_, n) => [
    ...connus.filter((x) => x.r.niveau === n).sort(parNom),
    ...autres.filter((x) => x.r.niveau === n).sort(parNom),
  ])

  const ligne = ({ r, etiquette, gratuit, prepare }: Entree) => {
    const e = effetSort(p, r)
    const inc = incantationPour(p, r.id)
    const droite = r.calcul.type === 'sauvegarde' ? `DD ${inc.dd}` : r.calcul.type === 'attaque' ? signe(inc.attaque) : e.soins ?? null
    const sous2 = r.calcul.type === 'sauvegarde' ? `JS ${r.calcul.carac![0].toUpperCase()}${r.calcul.carac!.slice(1)}` : e.degats ?? (e.soins ? 'soins' : '')
    return (
      <div key={r.id} className={`avec-epingle ${prepare ? 'sort-prepare' : 'sort-non-prepare'}`}>
        <Ligne onClick={() => setOuvert(r.id)} icone={r.calcul.degats ? 'flamme' : r.calcul.soins ? 'coeur' : 'etincelle'} cout={cout(r.incantation)}
          titre={<><span>{r.niveau > 0 && <span className={`marque marque-texte${prepare ? ' plein' : ''}`} aria-label={prepare ? 'préparé' : 'non préparé'} />}{r.nom}</span>
            {etiquette && <span className="doux">({etiquette})</span>}{p.concentration === r.id && <span className="badge badge-arcane">en cours</span>}</>}
          sous={[libelleCout(r.incantation), r.portee, r.concentration ? 'concentration' : '', gratuit ? '1 fois gratuit' : ''].filter(Boolean).join(' · ')}
          droite={droite ? <><span className="chiffre-m">{droite}</span>{sous2 && <small>{sous2}</small>}</> : undefined} />
        {prepare ? <Epingle id={`sort:${r.id}`} nom={r.nom} /> : <span className="place-epingle" aria-hidden="true" />}
      </div>
    )
  }

  // Sorts d'origine (espèce, Initié à la magie) : leur caractéristique d'incantation se choisit ici.
  const io = incantationOrigine(p)
  const carteOrigine = origine.length > 0 && (
    <Carte titre="Sorts d’origine" droite={`DD ${io.dd} · attaque ${signe(io.attaque)}`}>
      <p className="doux">Sorts de ton espèce ou de ton don : {[...new Set(origine.map((o) => o.nomSource))].join(', ')}. Tu les as toujours, sans emplacement de sort pour les mineurs.</p>
      <Segmente libelle="Caractéristique d’incantation" valeur={io.carac} onChange={(v) => modifier((q) => choisirCaracOrigine(q, v as Carac))}
        options={CARACS_ORIGINE.map((c) => ({ id: c, libelle: NOM_CARAC[c] }))} />
    </Carte>
  )

  if (!estLanceur(p)) {
    const liste = connus.sort((a, b) => a.r.niveau - b.r.niveau || parNom(a, b))
    return (
      <>
        <EnTete sous={origine.length ? `Sorts d’origine · DD ${io.dd} · attaque ${signe(io.attaque)}` : 'Sorts'} />
        <main className="contenu pile">
          {origine.length ? (
            <>
              <Carte titre="Mes sorts" droite={`${liste.length}`}>{liste.map(ligne)}</Carte>
              {carteOrigine}
              <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
            </>
          ) : <Carte><p className="doux">Ce personnage ne lance pas de sorts.</p></Carte>}
        </main>
        {ouvert && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
      </>
    )
  }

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
        <Carte>
          <Ligne onClick={() => setOuvert('#incantation')} icone="etincelle" titre={<>Incantation : {NOM_CARAC[inc.carac]}{(estModifie(p, 'dd-sorts') || estModifie(p, 'attaque-sorts')) && <span className="crayon-ligne" role="img" aria-label="modifiée à la main"><Icone nom="crayon" taille={12} /></span>}</>}
            sous="Ton DD de sauvegarde et ton bonus d’attaque de sort" droite={<span className="chiffre-m">DD {inc.dd} · {signe(inc.attaque)}</span>} />
        </Carte>
        {carteOrigine}
        <p className="legende"><span className="marque plein" /> Préparé <span className="marque" /> Non préparé</p>
        <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
      </main>
      {ouvert === '#incantation' && (
        <Feuille titre="Incantation" sousTitre={`Caractéristique : ${NOM_CARAC[inc.carac]}`} onFermer={() => setOuvert(null)}>
          <Calcul lignes={[{ libelle: 'Base', valeur: '8' }, { libelle: NOM_CARAC[inc.carac], valeur: signe(inc.mod) }, { libelle: 'Maîtrise', valeur: signe(maitriseDe(p)) }]}
            total={{ libelle: 'DD des sorts', valeur: String(inc.dd) }} />
          <p className="doux">La cible d’un sort à sauvegarde doit atteindre ce DD. Ton bonus d’attaque de sort vaut {NOM_CARAC[inc.carac]} + maîtrise : {signe(inc.attaque)}.</p>
          <ModifierValeur cle="dd-sorts" libelle="DD des sorts" lire={(q) => incantation(q).dd} min={1} max={30} nommer />
          <ModifierValeur cle="attaque-sorts" libelle="Attaque de sort" lire={(q) => incantation(q).attaque} min={-5} max={20} format={signe} nommer />
        </Feuille>
      )}
      {ouvert && ouvert !== '#incantation' && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
    </>
  )
}

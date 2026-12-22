import { useState } from 'react'
import { Calcul, Carte, Feuille, Ligne, Segmente } from '../../composants/ui'
import { ModifierValeur } from '../../composants/ModifierValeur'
import { Icone } from '../../composants/Icone'
import { estModifie } from '../../regles/effets'
import { Epingle } from '../../composants/Epingle'
import { useModifier, usePerso } from '../../etat/magasin'
import { sort as sortRef, sousClasses } from '../../referentiel'
import type { Personnage } from '../../donnees/personnage'
import type { Sort } from '../../referentiel/schemas'
import { maitriseDe, NOM_CARAC, signe } from '../../regles/caracteristiques'
import { aGrimoire, ajouterAuGrimoire, classeDeLEntree, classesLanceuses, cout, effetSort, emplacements, estLanceur, estPrepare, incantation, incantationPour, preparation, sortsDOrigine, sortsParClasse, sortsPourGrimoire } from '../../regles/sorts'
import { classes } from '../../referentiel'
import { EnTete } from '../../composants/EnTete'
import { FeuilleSort } from './FeuilleSort'

const SOURCE: Record<string, string> = { don: 'Initié' }
// Retour JeanPhi du 2026-12-21 : un sort toujours préparé de sous-classe est étiqueté par SA sous-classe
// (« Guerre » pour le Domaine de la Guerre), plus par « Vie » écrit en dur.
const nomCourt = (nom: string) => nom.replace(/^(Domaine|Serment|Cercle|Collège|Voie|Patron|Lignée|Tradition|Archétype|Conclave)\s+(de la |de l’|de l'|du |des |de |d’|d')?/i, '')
const etiquetteSousClasse = (p: Personnage, ref: string) => {
  for (const n of p.niveaux) {
    const sc = n.sousClasse ? sousClasses[n.sousClasse] : undefined
    if (sc && Object.values(sc.sortsToujoursPrepares ?? {}).some((l) => l.includes(ref))) return nomCourt(sc.nom).replace(/^./, (c) => c.toUpperCase())
  }
  return undefined
}
const libelleCout = (t: string) => ({ action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', autre: t })[cout(t)]

export function Sorts() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [niveauChoisi, setNiveauVu] = useState<string | null>(null)
  // Lot 9 (RM70) : une carte d'incantation et un compteur de préparés par classe lanceuse.
  const lanceurs = classesLanceuses(p)
  const multi = lanceurs.length > 1
  const [classeInc, setClasseInc] = useState<string | undefined>(undefined)
  const inc = incantation(p, classeInc)
  const conc = p.concentration ? sortRef(p.concentration) : null
  const emp = emplacements(p)
  const niveauMax = Math.max(0, ...emp.map((e) => e.niveau))
  const grimoire = aGrimoire(p)
  // Lot 8b : l'occultiste n'a des emplacements qu'au niveau de pacte ; le magicien voit son grimoire.
  // Lot 9 : un occultiste multiclassé peut avoir les deux au même niveau.
  const texteEmp = (n: number) => emp.filter((e) => e.niveau === n && e.total > 0).map((e) => ` · ${e.restants}/${e.total} emplacements${e.pacte ? ' de pacte' : ''}`).join('')
  const nomClasse = (c?: string) => (c ? classes[c]?.nom ?? c : undefined)
  const listes = sortsParClasse(p)

  // Chaque niveau : d'abord les sorts préparés (marqués), puis le reste de la liste de clerc, en retrait.
  // Les sorts d'origine (espèce, Initié à la magie) sont rangés avec leur niveau, étiquetés par leur source
  // (décidé par JeanPhi le 2026-12-16 : plus d'onglet « Origine »). Un non-lanceur garde sa carte « Sorts d'origine ».
  type Entree = { r: Sort; etiquette?: string; gratuit?: boolean; aVolonte?: boolean; prepare: boolean; toujours?: boolean }
  const origine = sortsDOrigine(p)
  const estOrigine = (ref: string) => origine.some((o) => o.ref === ref)
  const connus: Entree[] = p.sorts.filter((s) => s.prepare && !estOrigine(s.ref)).map((s) => ({ r: sortRef(s.ref)!,
    etiquette: s.source === 'domaine' ? etiquetteSousClasse(p, s.ref) : SOURCE[s.source] ?? (multi ? nomClasse(classeDeLEntree(p, s)) : undefined), prepare: true, toujours: s.toujours })).filter((x) => x.r)
  const vus = new Set<string>()
  const autres: Entree[] = listes.flatMap((l) => l.sorts).filter((s) => !vus.has(s.id) && !!vus.add(s.id) && !estPrepare(p, s.id) && !estOrigine(s.id))
    .map((r) => ({ r, prepare: false, ...(multi ? { etiquette: listes.filter((l) => l.sorts.some((x) => x.id === r.id)).map((l) => nomClasse(l.classe)).join(', ') } : {}) }))
  const parNom = (a: Entree, b: Entree) => a.r.nom.localeCompare(b.r.nom, 'fr')
  const sortsOrigine: Entree[] = origine.map((o) => ({ r: sortRef(o.ref)!, etiquette: o.nomSource, gratuit: o.gratuit, aVolonte: o.aVolonte, prepare: true, toujours: true }))
    .filter((x) => x.r).sort((a, b) => a.r.niveau - b.r.niveau || parNom(a, b))
  const niveauHaut = Math.max(niveauMax, ...sortsOrigine.map((x) => x.r.niveau))
  const groupes = Array.from({ length: niveauHaut + 1 }, (_, n) => [
    // Retour JeanPhi du 2026-12-19 : les sorts toujours préparés en tête, avec un cadenas.
    ...[...connus, ...sortsOrigine].filter((x) => x.r.niveau === n && x.toujours).sort(parNom),
    ...connus.filter((x) => x.r.niveau === n && !x.toujours).sort(parNom),
    ...autres.filter((x) => x.r.niveau === n).sort(parNom),
  ])
  // Lot 8a : paladin et rôdeur n'ont pas de sorts mineurs : l'écran s'ouvre sur le niveau 1.
  const sansMineurs = groupes[0].length === 0 && groupes.length > 1
  const niveauVu = niveauChoisi ?? (sansMineurs ? '1' : '0')
  const carteOrigine = () => (
    <Carte titre="Sorts d’origine" droite="Toujours préparés">
      {sortsOrigine.map(ligne)}
      <p className="doux">Sorts de ton espèce, de ton don ou de ta sous-classe. Ouvre un sort pour voir (ou choisir) sa caractéristique d’incantation.</p>
    </Carte>
  )

  const ligne = ({ r, etiquette, gratuit, aVolonte, prepare, toujours }: Entree) => {
    const e = effetSort(p, r)
    const inc = incantationPour(p, r.id)
    const droite = r.calcul.type === 'sauvegarde' ? `DD ${inc.dd}` : r.calcul.type === 'attaque' ? signe(inc.attaque) : e.soins ?? null
    const sous2 = r.calcul.type === 'sauvegarde' ? `JS ${r.calcul.carac![0].toUpperCase()}${r.calcul.carac!.slice(1)}` : e.degats ?? (e.soins ? 'soins' : '')
    return (
      <div key={r.id} className={`avec-epingle ${prepare ? 'sort-prepare' : 'sort-non-prepare'}`}>
        <Ligne onClick={() => setOuvert(r.id)} icone={r.calcul.degats ? 'flamme' : r.calcul.soins ? 'coeur' : 'etincelle'} cout={cout(r.incantation)}
          titre={<><span>{toujours ? <span className="marque-toujours" role="img" aria-label="toujours préparé"><Icone nom="cadenas" taille={14} /></span> : r.niveau > 0 && <span className={`marque marque-texte${prepare ? ' plein' : ''}`} aria-label={prepare ? 'préparé' : 'non préparé'} />}{r.nom}</span>
            {etiquette && <span className="doux">({etiquette})</span>}{p.concentration === r.id && <span className="badge badge-arcane">en cours</span>}</>}
          sous={[libelleCout(r.incantation), r.portee, r.concentration ? 'concentration' : '', aVolonte ? 'à volonté' : gratuit ? 'gratuit 1×/repos long' : ''].filter(Boolean).join(' · ')}
          droite={droite ? <><span className="chiffre-m">{droite}</span>{sous2 && <small>{sous2}</small>}</> : undefined} />
        {prepare ? <Epingle id={`sort:${r.id}`} nom={r.nom} /> : <span className="place-epingle" aria-hidden="true" />}
      </div>
    )
  }

  if (!estLanceur(p))
    return (
      <>
        <EnTete />
        <main className="contenu pile">
          {origine.length ? (
            <>
              {carteOrigine()}
              <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
            </>
          ) : <Carte><p className="doux">Ce personnage ne lance pas de sorts.</p></Carte>}
        </main>
        {ouvert && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
      </>
    )

  return (
    <>
      <EnTete />
      <main className="contenu pile">
        {conc && (
          <div className="bandeau-arcane">
            <span><b>Concentration</b> · {conc.nom}</span>
            <button className="lien" onClick={() => modifier((q) => ({ ...q, concentration: null }))}>Arrêter</button>
          </div>
        )}
        {/* Retour JeanPhi du 2026-12-18 : une carte compacte au-dessus des niveaux (incantation, DD, attaque, préparés) ; elle ouvre la feuille Incantation. */}
        {lanceurs.map((n) => {
          const i = incantation(p, n.classe), prep = preparation(p, n.classe)
          return (
            <button key={n.classe} className="carte-incantation" onClick={() => { setClasseInc(n.classe); setOuvert('#incantation') }}>
              <span><small>{multi ? classes[n.classe].nom : 'Incantation'}</small><b>{NOM_CARAC[i.carac]}{(estModifie(p, 'dd-sorts') || estModifie(p, 'attaque-sorts')) && <span className="crayon-ligne" aria-hidden="true"><Icone nom="crayon" taille={12} /></span>}</b></span>
              <span><small>DD</small><b>{i.dd}</b></span>
              <span><small>Attaque</small><b>{signe(i.attaque)}</b></span>
              <span className={prep.depassement ? 'trop' : ''}><small>Préparés</small><b>{prep.affiche}</b></span>
            </button>
          )
        })}
        <Segmente libelle="Niveau des sorts" valeur={niveauVu} onChange={setNiveauVu}
          options={groupes.flatMap((_, n) => (n === 0 && sansMineurs ? [] : [{ id: String(n), libelle: n === 0 ? 'Mineurs' : `Niv. ${n}` }]))} />
        {groupes.map((g, n) => String(n) === niveauVu && (
          <Carte key={n} titre={n === 0 ? 'Sorts mineurs' : `Niveau ${n}`} droite={n === 0 ? 'Illimités' : `${g.filter((x) => x.prepare).length} préparés${texteEmp(n)}`}>
            {g.map(ligne)}
            {grimoire && n > 0 && <button className="lien" onClick={() => setOuvert('#grimoire')}>+ Ajouter un sort à mon grimoire</button>}
          </Carte>
        ))}
        <p className="legende"><span className="marque-toujours"><Icone nom="cadenas" taille={14} /></span> Toujours préparé <span className="marque plein" /> Préparé <span className="marque" /> Non préparé</p>
        <p className="legende"><span className="cle cout-action" />Action <span className="cle cout-bonus" />Action bonus <span className="cle cout-reaction" />Réaction</p>
      </main>
      {ouvert === '#incantation' && (
        <Feuille titre={multi ? `Incantation (${nomClasse(classeInc)})` : 'Incantation'} sousTitre={`Caractéristique : ${NOM_CARAC[inc.carac]}`} onFermer={() => setOuvert(null)}>
          <Calcul lignes={[{ libelle: 'Base', valeur: '8' }, { libelle: NOM_CARAC[inc.carac], valeur: signe(inc.mod) }, { libelle: 'Maîtrise', valeur: signe(maitriseDe(p)) }]}
            total={{ libelle: 'DD des sorts', valeur: String(inc.dd) }} />
          <p className="doux">La cible d’un sort à sauvegarde doit atteindre ce DD. Ton bonus d’attaque de sort vaut {NOM_CARAC[inc.carac]} + maîtrise : {signe(inc.attaque)}.</p>
          <ModifierValeur cle="dd-sorts" libelle="DD des sorts" lire={(q) => incantation(q).dd} min={1} max={30} nommer />
          <ModifierValeur cle="attaque-sorts" libelle="Attaque de sort" lire={(q) => incantation(q).attaque} min={-5} max={20} format={signe} nommer />
        </Feuille>
      )}
      {ouvert === '#grimoire' && <FeuilleGrimoire niveau={Number(niveauVu)} onFermer={() => setOuvert(null)} />}
      {ouvert && !ouvert.startsWith('#') && <FeuilleSort id={ouvert} onFermer={() => setOuvert(null)} />}
    </>
  )
}

// RM54 (lot 8b) : un sort trouvé (parchemin, grimoire d'un autre) s'ajoute au grimoire. L'app ne gère pas l'or :
// elle rappelle seulement le coût de la copie.
function FeuilleGrimoire({ niveau, onFermer }: { niveau: number; onFermer: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const liste = sortsPourGrimoire(p).filter((s) => s.niveau === niveau).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  return (
    <Feuille titre="Ajouter à mon grimoire" sousTitre={`Sorts de magicien du niveau ${niveau}`} onFermer={onFermer}>
      <p className="doux">Copier un sort trouvé prend 2 heures et coûte 50 po par niveau du sort ({2 * niveau} h et {50 * niveau} po ici). Retire l’or toi-même dans le Sac.</p>
      {liste.length ? liste.map((s) => (
        <Ligne key={s.id} icone="livre" titre={s.nom} sous={[s.ecole, s.portee].filter(Boolean).join(' · ')}
          droite={<span className="lien">Ajouter</span>} onClick={() => { modifier((q) => ajouterAuGrimoire(q, [s.id])); onFermer() }} />
      )) : <p className="doux">Tous les sorts de ce niveau sont déjà dans ton grimoire.</p>}
    </Feuille>
  )
}

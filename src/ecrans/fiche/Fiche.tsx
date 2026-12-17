import { useState } from 'react'
import { Carte, Feuille, Ligne } from '../../composants/ui'
import { usePerso } from '../../etat/magasin'
import type { Carac } from '../../referentiel/schemas'
import { bonusMaitrise, CARACS, caracteristiquesPrincipales, competencesCalculees, modificateur, niveauTotal, perceptionPassive, sauvegardes, signe, valeurs, type LigneCompetence } from '../../regles/caracteristiques'
import { MarqueurMaitrise, TuileCaracteristique } from '../../composants/jeu'
import { estModifie } from '../../regles/effets'
import { Icone } from '../../composants/Icone'
import { BadgeModifie } from '../../composants/jeu'
import { EnTete } from '../../composants/EnTete'
import { FeuilleCarac } from './FeuilleCarac'
import { FeuilleCompetence } from './FeuilleCompetence'
import { libelleEspece, libelleHistorique } from '../../regles/identite'


type Ouvert = null | { carac: Carac } | { comp: LigneCompetence } | 'toutes' | 'maitrise' | 'passive'

export function Fiche() {
  const p = usePerso()
  const [ouvert, setOuvert] = useState<Ouvert>(null)
  const principales = caracteristiquesPrincipales(p)
  const fermer = () => setOuvert(null)
  const v = valeurs(p)
  const js = sauvegardes(p)
  const comps = competencesCalculees(p)
  const niv = niveauTotal(p)
  const pb = bonusMaitrise(niv)

  const ligneComp = (c: LigneCompetence) => (
    <Ligne key={c.id} onClick={() => setOuvert({ comp: c })}
      titre={<><MarqueurMaitrise niveau={c.expertise ? 'expertise' : c.maitrise ? 'maitrise' : 'aucune'} />{c.nom}{c.source && <span className="doux">({c.source})</span>}{estModifie(p, `competence:${c.id}`) && <span className="crayon-ligne" role="img" aria-label="modifiée à la main"><Icone nom="crayon" taille={12} /></span>}</>}
      droite={<span className="comp-droite"><span className="badge">{c.carac.toUpperCase()}</span><span className="chiffre-m">{signe(c.bonus)}</span></span>} />
  )

  return (
    <>
      <EnTete sous={`${libelleEspece(p)} · ${libelleHistorique(p)}`} />
      <main className="contenu pile">
        <Carte titre="Caractéristiques" droite={<><MarqueurMaitrise niveau="maitrise" /> Sauvegarde maîtrisée</>}>
          <div className="grille-3">
            {CARACS.map((c) => {
              const tuile = <TuileCaracteristique key={c} carac={c} mod={signe(modificateur(v[c]))} valeur={v[c]} js={{ bonus: signe(js[c].bonus), maitrise: js[c].maitrise }}
                principale={principales.some((x) => x.carac === c)} onClick={() => setOuvert({ carac: c })} />
              return estModifie(p, `carac:${c}`) || estModifie(p, `sauvegarde:${c}`) ? <BadgeModifie key={c}>{tuile}</BadgeModifie> : tuile
            })}
          </div>
        </Carte>
        <div className="grille-2">
          <button className="tuile" onClick={() => setOuvert('maitrise')}><span className="etiquette">Maîtrise</span><span className="chiffre-l">{signe(pb)}</span></button>
          <button className="tuile" onClick={() => setOuvert('passive')}><span className="etiquette">Perception passive</span><span className="chiffre-l">{perceptionPassive(p)}</span></button>
        </div>
        <Carte titre="Compétences maîtrisées" droite={comps.some((c) => c.expertise) ? <><MarqueurMaitrise niveau="expertise" /> Expertise (maîtrise doublée)</> : undefined}>
          {comps.filter((c) => c.maitrise).map(ligneComp)}
          <button className="lien" onClick={() => setOuvert('toutes')}>Toutes les compétences ({comps.length})</button>
        </Carte>
      </main>

      {ouvert && typeof ouvert === 'object' && 'carac' in ouvert && <FeuilleCarac carac={ouvert.carac} onFermer={fermer} />}
      {ouvert && typeof ouvert === 'object' && 'comp' in ouvert && <FeuilleCompetence c={ouvert.comp} onFermer={fermer} />}
      {ouvert === 'toutes' && <Feuille titre="Toutes les compétences" onFermer={fermer}>{comps.map(ligneComp)}</Feuille>}
      {ouvert === 'maitrise' && (
        <Feuille titre="Bonus de maîtrise" onFermer={fermer}>
          <p>Il s’ajoute à tout ce que tu maîtrises : attaques avec tes armes, sorts, compétences et sauvegardes maîtrisées.</p>
          <p className="doux">Il dépend de ton niveau total : +2 du niveau 1 au 4, +3 du 5 au 8, puis +1 tous les 4 niveaux.</p>
        </Feuille>
      )}
      {ouvert === 'passive' && (
        <Feuille titre="Perception passive" onFermer={fermer}>
          <p>10 + ton bonus de Perception ({signe(comps.find((c) => c.id === 'perception')!.bonus)}) = <b>{perceptionPassive(p)}</b>.</p>
          <p className="doux">Le MJ s’en sert pour savoir si tu remarques quelque chose sans le chercher.</p>
        </Feuille>
      )}
    </>
  )
}

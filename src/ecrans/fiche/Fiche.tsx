import { useState } from 'react'
import { Icone } from '../../composants/Icone'
import { Carte, Feuille, Ligne } from '../../composants/ui'
import { useModifier, usePerso } from '../../etat/magasin'
import { classes } from '../../referentiel'
import type { Carac } from '../../referentiel/schemas'
import { bonusMaitrise, CARACS, competencesCalculees, modificateur, niveauTotal, perceptionPassive, sauvegardes, signe, valeurs, type LigneCompetence } from '../../regles/caracteristiques'
import { EnTete } from '../../composants/EnTete'
import { FeuilleCarac } from './FeuilleCarac'
import { FeuilleCompetence } from './FeuilleCompetence'

// Seuils d'XP du SRD pour passer au niveau suivant.
const XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000]
const nb = (n: number) => n.toLocaleString('fr-BE')

type Ouvert = null | { carac: Carac } | { comp: LigneCompetence } | 'toutes' | 'maitrise' | 'inspiration' | 'passive'

export function Fiche() {
  const p = usePerso()
  const modifier = useModifier()
  const [ouvert, setOuvert] = useState<Ouvert>(null)
  const fermer = () => setOuvert(null)
  const v = valeurs(p)
  const js = sauvegardes(p, classes.clerc.sauvegardes)
  const comps = competencesCalculees(p)
  const niv = niveauTotal(p)
  const pb = bonusMaitrise(niv)

  const ligneComp = (c: LigneCompetence) => (
    <Ligne key={c.id} onClick={() => setOuvert({ comp: c })}
      titre={<><span className={`marque${c.maitrise ? ' plein' : ''}`} aria-label={c.maitrise ? 'maîtrisée' : 'non maîtrisée'} />{c.nom}{c.source && <span className="doux">({c.source})</span>}</>}
      droite={<span className="comp-droite"><span className="badge">{c.carac.toUpperCase()}</span><span className="chiffre-m">{signe(c.bonus)}</span></span>} />
  )

  return (
    <>
      <EnTete sous={<>{p.progression === 'xp' ? <span className="chiffre-xp">{nb(p.xp)} / {nb(XP[niv] ?? p.xp)} XP · </span> : null}Clerc {niv} · Humain · Acolyte</>} />
      <main className="contenu pile">
        <Carte titre="Caractéristiques" droite={<><span className="marque plein" /> Sauvegarde maîtrisée</>}>
          <div className="grille-3">
            {CARACS.map((c) => (
              <button key={c} className="carac" onClick={() => setOuvert({ carac: c })} aria-label={`${c}, modificateur ${signe(modificateur(v[c]))}, valeur ${v[c]}`}>
                <span className="etiquette">{c}</span>
                <span className="chiffre-l">{signe(modificateur(v[c]))}</span>
                <span className="carac-valeur">{v[c]}</span>
                <span className="carac-js">{js[c].maitrise && <span className="marque plein" />}JS {signe(js[c].bonus)}</span>
              </button>
            ))}
          </div>
        </Carte>
        <div className="grille-3">
          <button className="tuile" onClick={() => setOuvert('maitrise')}><span className="etiquette">Maîtrise</span><span className="chiffre-l">{signe(pb)}</span></button>
          <button className="tuile" onClick={() => setOuvert('passive')}><span className="etiquette">Perception passive</span><span className="chiffre-l">{perceptionPassive(p)}</span></button>
          <button className="tuile" onClick={() => setOuvert('inspiration')} aria-label={`Inspiration héroïque : ${p.inspiration ? 'disponible' : 'non'}`}>
            <span className="etiquette">Inspiration</span>
            <span className={`etoile${p.inspiration ? ' pleine' : ''}`}><Icone nom="etoile" taille={30} /></span>
          </button>
        </div>
        <Carte titre="Compétences maîtrisées">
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
      {ouvert === 'inspiration' && (
        <Feuille titre="Inspiration héroïque" sousTitre={p.inspiration ? 'Disponible' : 'Pas disponible'} onFermer={fermer}>
          <p>Dépense-la pour relancer un dé juste après l’avoir lancé. Tu n’en as jamais plus d’une.</p>
          <p className="doux">Humain, Ingénieux : tu la récupères à chaque repos long.</p>
          <button className="bouton bouton-plein bouton-large" onClick={() => { modifier((q) => ({ ...q, inspiration: !q.inspiration })); fermer() }}>
            {p.inspiration ? 'Je la dépense' : 'Je l’ai reçue'}
          </button>
        </Feuille>
      )}
    </>
  )
}

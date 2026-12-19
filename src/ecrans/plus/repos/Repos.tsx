// Repos court et long (RM9 à RM12).
import { useState } from 'react'
import { Bouton, Carte } from '../../../composants/ui'
import { depot, lancer, noterLancer, useModifier, usePerso } from '../../../etat/magasin'
import { pvMax } from '../../../regles/defense'
import { changementsReposLong, depenserDeDeVie, desDeVie, gainsReposCourt, reposCourt, reposLong, ressources } from '../../../regles/repos'
import { emplacements } from '../../../regles/sorts'
import { codeActif } from '../../../regles/effets'
import { SousEcran } from '../../../composants/EnTete'

export function Repos({ retour }: { retour: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [etape, setEtape] = useState<'choix' | 'court' | 'long'>('choix')
  const [jets, setJets] = useState<{ de: number; gain: number }[]>([])
  const [saisie, setSaisie] = useState('')
  const d = desDeVie(p)
  const gains = gainsReposCourt(p)
  const res = ressources(p)
  const max = pvMax(p)
  const e1 = emplacements(p)[0]
  const depenser = (de: number) => {
    const q = depenserDeDeVie(p, de)
    if (!q) return
    setJets([...jets, { de, gain: q.pv.actuels - p.pv.actuels }])
    modifier(() => q)
    setSaisie('')
  }

  if (etape === 'court')
    return (
      <SousEcran perso titre="Repos court" onRetour={() => setEtape('choix')}>
        <div className="pile">
          <Carte titre="Dés de vie" droite={`${d.restants} sur ${d.total} · d${d.faces} ${d.modCon >= 0 ? '+' : '−'} ${Math.abs(d.modCon)}`}>
            <p className="pv-chiffres"><span className="chiffre-xl">{p.pv.actuels}</span><span className="chiffre-m doux">/ {max} PV</span></p>
            {jets.map((j, i) => <p key={i} className="doux">Dé {i + 1} : {j.de} {d.modCon >= 0 ? '+' : '−'} {Math.abs(d.modCon)} → +{j.gain} PV</p>)}
            {d.restants > 0 && p.pv.actuels < max ? (
              <div className="grille-1">
                <Bouton variante="plein" large icone="d20" onClick={() => { const de = lancer(d.faces); noterLancer(`Dé de vie : d${d.faces} ${d.modCon >= 0 ? '+' : '−'} ${Math.abs(d.modCon)}`, [de], Math.max(0, de + d.modCon)); depenser(de) }}>Lancer un d{d.faces}</Bouton>
                <div className="champ-ligne">
                  <input className="saisie saisie-courte" inputMode="numeric" placeholder={`1 à ${d.faces}`} value={saisie} aria-label="Résultat de ton vrai dé"
                    onChange={(e) => setSaisie(e.target.value.replace(/\D/g, ''))} />
                  <Bouton desactive={!(Number(saisie) >= 1 && Number(saisie) <= d.faces)} onClick={() => depenser(Number(saisie))}>J’ai lancé mon vrai dé</Bouton>
                </div>
              </div>
            ) : <p className="doux">{d.restants === 0 ? 'Plus de dé de vie : ils reviennent au repos long.' : 'Tes PV sont au maximum.'}</p>}
          </Carte>
          <Bouton variante="plein" large onClick={() => { modifier(reposCourt); retour() }}>Terminer le repos court{gains.length ? ` (${gains.map((g) => g.nom.toLowerCase()).join(', ')})` : ''}</Bouton>
        </div>
      </SousEcran>
    )

  if (etape === 'long') {
    const ch = changementsReposLong(p)
    return (
      <SousEcran perso titre="Repos long" onRetour={() => setEtape('choix')}>
        <div className="pile">
          <Carte titre="Ce qui change">
            {ch.length === 0 && <p className="doux">Rien à récupérer : tout est déjà au maximum.</p>}
            {ch.map((c) => (
              <div className="avant-apres" key={c.libelle}><span>{c.libelle}</span><span><span className="doux">{c.avant}</span> → <b>{c.apres}</b></span></div>
            ))}
          </Carte>
          <p className="doux">Tu pourras aussi changer tes sorts préparés (onglet Sorts).</p>
          <Bouton variante="plein" large onClick={() => { modifier(reposLong); void depot.viderLanceur(p.id); retour() }}>Terminer le repos long</Bouton>
          <Bouton large onClick={() => setEtape('court')}>Repos interrompu : seulement les bénéfices d’un repos court</Bouton>
        </div>
      </SousEcran>
    )
  }

  return (
    <SousEcran perso titre="Repos" onRetour={retour}>
      <div className="pile">
        <p className="doux">Ce que {p.nom} récupère, d’après sa fiche actuelle :</p>
        <Carte titre="Repos court" droite="1 heure">
          <ul className="liste">
            <li>Dépenser des dés de vie pour regagner des PV ({d.restants} d{d.faces} disponibles)</li>
            {gains.map((g) => <li key={g.nom}>{g.nom} : {g.avant} → {g.apres}</li>)}
          </ul>
          <Bouton variante="plein" large desactive={p.pv.actuels === 0} onClick={() => { setJets([]); setEtape('court') }}>Commencer</Bouton>
        </Carte>
        <Carte titre="Repos long" droite="8 heures">
          <ul className="liste">
            <li>Tous les PV ({p.pv.actuels} → {max}) et tous les dés de vie</li>
            {e1 && <li>Tous les emplacements de sort (niv. 1 : {e1.restants} → {e1.total})</li>}
            {res.length > 0 && <li>{res.map((r) => r.nom).join(', ')} au maximum</li>}
            {p.sorts.some((s) => s.source === 'don') && <li>Sort gratuit d’Initié à la magie à nouveau</li>}
            {codeActif(p, 'inspiration-repos-long') && <li>Inspiration héroïque (Ingénieux)</li>}
            {p.epuisement > 0 && <li>Épuisement −1</li>}
          </ul>
          <Bouton variante="plein" large desactive={p.pv.actuels === 0} onClick={() => setEtape('long')}>Commencer</Bouton>
        </Carte>
        <p className="doux">Un repos est interrompu si tu joues l’initiative, lances un sort autre qu’un sort mineur ou subis des dégâts. Il faut au moins 1 PV pour commencer.</p>
      </div>
    </SousEcran>
  )
}

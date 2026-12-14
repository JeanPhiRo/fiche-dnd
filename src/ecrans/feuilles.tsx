// Les feuilles d'info « je touche, je comprends » et les feuilles d'action du POC.
import { useEffect, useState } from 'react'
import { Bascule, Bouton, Calcul, Feuille, Pastilles, Segmente } from '../composants/ui'
import { JetD20, JetDes } from '../composants/Lanceur'
import { useModifier, usePerso } from '../etat/magasin'
import { classes, competences as COMPETENCES, sort as sortRef, texteSort, textes } from '../referentiel'
import type { TexteSort } from '../referentiel/schemas'
import type { Carac } from '../referentiel/schemas'
import { bonusMaitrise, competencesCalculees, modificateur, niveauTotal, NOM_CARAC, sauvegardes, signe, valeurs, type LigneCompetence } from '../regles/caracteristiques'
import { ajouterTemporaires, appliquerDegats, appliquerSoins, classeArmure, ddConcentration, initiative, pvMax } from '../regles/defense'
import { formatKg, formatMetres, poids, vitesse } from '../regles/inventaire'
import { conduitDivin, optionsConduit } from '../regles/repos'
import { basculerPreparation, depenserEmplacement, effetSort, emplacements, estPrepare, incantation } from '../regles/sorts'
import { basculerEpingle, type LigneAttaque } from '../regles/combat'

type Fermer = { onFermer: () => void }
const sauvegardesClasse = () => classes.clerc.sauvegardes

export function FeuilleCA({ onFermer }: Fermer) {
  const p = usePerso()
  const ca = classeArmure(p)
  return (
    <Feuille titre="Classe d’armure" sousTitre="Le chiffre qu’un ennemi doit atteindre pour te toucher." onFermer={onFermer}>
      <Calcul lignes={ca.lignes.map((l) => ({ libelle: l.libelle, valeur: String(l.valeur) }))} total={{ libelle: 'CA', valeur: String(ca.total) }} />
      <p className="doux">Elle se met à jour quand tu équipes ou retires une armure ou un bouclier dans le Sac.</p>
    </Feuille>
  )
}

export function FeuilleInitiative({ onFermer }: Fermer) {
  const p = usePerso()
  const ini = initiative(p)
  const dex = modificateur(valeurs(p).dex)
  return (
    <Feuille titre="Initiative" sousTitre="Ton rang dans l’ordre du combat." onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Dextérité', valeur: signe(dex) }, ...(ini.vigilant ? [{ libelle: 'Vigilant (bonus de maîtrise)', valeur: signe(ini.total - dex) }] : [])]}
        total={{ libelle: 'Initiative', valeur: signe(ini.total) }} />
      <JetD20 libelle="Initiative" bonus={ini.total} />
    </Feuille>
  )
}

export function FeuilleVitesse({ onFermer }: Fermer) {
  const p = usePerso()
  const v = vitesse(p)
  const w = poids(p)
  return (
    <Feuille titre="Vitesse" sousTitre="La distance que tu parcours à ton tour." onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Humain', valeur: '9 m' }, ...v.raisons.map((r) => ({ libelle: r, valeur: '' }))]} total={{ libelle: 'Vitesse', valeur: formatMetres(v.metres) }} />
      <p className="doux">Sur une carte quadrillée, 1 case = 1,50 m : {Math.floor(v.metres / 1.5)} cases. Charge : {formatKg(w.total)} sur {formatKg(w.capacite)}.</p>
    </Feuille>
  )
}

export function FeuillePV({ mode: initial, onFermer }: Fermer & { mode: 'degats' | 'soins' }) {
  const p = usePerso()
  const modifier = useModifier()
  const [mode, setMode] = useState<'degats' | 'soins' | 'temporaires'>(initial)
  const [n, setN] = useState('')
  const [rappel, setRappel] = useState<{ dd: number; sort: string } | null>(null)
  const valeur = Math.max(0, Math.floor(Number(n) || 0))
  const appliquer = () => {
    if (!valeur) return
    if (mode === 'degats') {
      const pv = appliquerDegats(p, valeur)
      const conc = p.concentration && pv.actuels > 0 ? p.concentration : null
      modifier((q) => ({ ...q, pv, concentration: pv.actuels === 0 ? null : q.concentration }))
      if (conc) { setRappel({ dd: ddConcentration(valeur), sort: sortRef(conc)?.nom ?? conc }); return }
    } else if (mode === 'soins') {
      modifier((q) => ({ ...q, pv: appliquerSoins(q, valeur), jetsContreLaMort: { reussites: 0, echecs: 0 } }))
    } else modifier((q) => ({ ...q, pv: ajouterTemporaires(q, valeur) }))
    onFermer()
  }
  if (rappel)
    return (
      <Feuille titre="Concentration" sousTitre={`Pour garder ${rappel.sort}`} onFermer={onFermer}
        pied={<><Bouton onClick={() => { modifier((q) => ({ ...q, concentration: null })); onFermer() }}>Je l’ai perdue</Bouton><Bouton variante="plein" onClick={onFermer}>Je la garde</Bouton></>}>
        <p>Jet de sauvegarde de Constitution, <b>DD {rappel.dd}</b> (la moitié des dégâts, au moins 10).</p>
        <JetD20 libelle="JS Constitution" bonus={sauvegardes(p, sauvegardesClasse()).con.bonus} />
      </Feuille>
    )
  return (
    <Feuille titre="Points de vie" sousTitre={`${p.pv.actuels} sur ${pvMax(p)}${p.pv.temporaires ? ` · +${p.pv.temporaires} temporaires` : ''}`} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!valeur} onClick={appliquer}>
        {mode === 'degats' ? `Retirer ${valeur || ''} PV` : mode === 'soins' ? `Rendre ${valeur || ''} PV` : `Ajouter ${valeur || ''} PV temporaires`}</Bouton>}>
      <Segmente libelle="Type" valeur={mode} onChange={setMode}
        options={[{ id: 'degats', libelle: 'Dégâts' }, { id: 'soins', libelle: 'Soins' }, { id: 'temporaires', libelle: 'Temporaires' }]} />
      <input className="saisie-nombre" inputMode="numeric" pattern="[0-9]*" autoFocus aria-label="Nombre de points de vie" placeholder="0" value={n}
        onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && appliquer()} />
      <p className="doux">
        {mode === 'degats' ? 'Les PV temporaires partent en premier.' : mode === 'soins' ? 'Jamais au-delà du maximum.' : 'Ils ne s’additionnent pas : on garde le plus grand nombre.'}
      </p>
    </Feuille>
  )
}

export function FeuilleAttaque({ ligne, onFermer }: Fermer & { ligne: LigneAttaque }) {
  const p = usePerso()
  if (ligne.sort) return <FeuilleSort id={ligne.sort} onFermer={onFermer} />
  const a = ligne
  return (
    <Feuille titre={a.nom} sousTitre={a.sous} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Attaque', valeur: a.annonce }, { libelle: 'Dégâts', valeur: `${a.degats} ${a.typeDegats ?? ''}` }]} />
      <JetD20 libelle="Pour toucher" bonus={a.bonus ?? 0} />
      <JetDes formule={a.degats} libelle={`Dégâts ${a.typeDegats ?? ''}`} critique />
      <p className="doux">Bonus de maîtrise {signe(bonusMaitrise(niveauTotal(p)))} compris si tu maîtrises l’arme.</p>
    </Feuille>
  )
}

// « V, S, M (un symbole sacré…) » → le matériel entre parenthèses.
const materiel = (c: string) => c.match(/M \((.*)\)\s*$/)?.[1] ?? null
const libelleCout = (t: string) => t.replace(/^action Bonus/i, 'Action bonus').replace(/^action/i, 'Action').replace(/^réaction/i, 'Réaction')

// Le texte arrive un instant après l'ouverture (fichier chargé à la demande, puis gardé en mémoire).
function TexteDuSort({ id }: { id: string }) {
  const [t, setT] = useState<TexteSort | null>(null)
  useEffect(() => {
    let actif = true
    texteSort(id).then((x) => { if (actif) setT(x ?? null) })
    return () => { actif = false }
  }, [id])
  if (!t) return <div className="texte-regle doux" aria-busy="true">Chargement du texte…</div>
  return (
    <>
      <div className="texte-regle">{t.texte}</div>
      {t.niveauSuperieur && <div className="texte-regle"><b>Emplacement de niveau supérieur.</b> {t.niveauSuperieur}</div>}
      {t.ameliorationMineure && <div className="texte-regle"><b>Amélioration de sort mineur.</b> {t.ameliorationMineure}</div>}
    </>
  )
}

export function FeuilleSort({ id, onFermer }: Fermer & { id: string }) {
  const p = usePerso()
  const modifier = useModifier()
  const s = sortRef(id)!
  const perso = p.sorts.find((x) => x.ref === id)
  const prepare = s.niveau === 0 || estPrepare(p, id)
  const dispo = emplacements(p).filter((e) => e.niveau >= s.niveau && e.restants > 0)
  const [niv, setNiv] = useState(String(dispo[0]?.niveau ?? s.niveau))
  const [lance, setLance] = useState(false)
  const [info, setInfo] = useState<string | null>(null)
  const inc = incantation(p)
  const e = effetSort(p, s, Number(niv))
  const gratuit = perso?.source === 'don' && s.niveau > 0 && !p.sortGratuitUtilise
  const idLigne = `sort:${id}`
  const epingle = p.favoris.epingles.includes(idLigne)
  const preparer = () => {
    const r = basculerPreparation(p, id)
    if (r.ok) { modifier(() => r.perso); setInfo(estPrepare(r.perso, id) ? 'Sort préparé.' : 'Sort retiré de tes sorts préparés.') }
    else setInfo(r.raison)
  }
  const lancerSort = (avecEmplacement: boolean) => {
    modifier((q) => ({
      ...q,
      emplacementsDepenses: avecEmplacement ? (depenserEmplacement(q, Number(niv)) ?? q.emplacementsDepenses) : q.emplacementsDepenses,
      sortGratuitUtilise: avecEmplacement ? q.sortGratuitUtilise : true,
      concentration: s.concentration ? id : q.concentration,
      // La journée commence : la liste des sorts préparés se fige jusqu'au prochain repos long.
      preparationOuverte: false,
    }))
    setLance(true)
  }
  return (
    <Feuille titre={s.nom} sousTitre={`${s.niveau === 0 ? 'Sort mineur' : `Niveau ${s.niveau}`} · ${s.ecole}${s.rituel ? ' · rituel' : ''}${s.niveau > 0 ? (prepare ? (perso?.toujours ? ' · toujours préparé' : ' · préparé') : ' · non préparé') : ''}`}
      onFermer={onFermer}
      actions={<>
        {prepare && (
          <Bascule nu actif={epingle} icone="epingle" libelleActif="Désépingler de l’écran Combat" libelleInactif="Épingler sur l’écran Combat"
            onClick={() => { modifier((q) => basculerEpingle(q, idLigne)); setInfo(epingle ? 'Retiré des épinglés de l’écran Combat.' : 'Épinglé sur l’écran Combat.') }} />
        )}
        {s.niveau > 0 && <Bascule actif={prepare} icone="livre" libelleActif="Préparé : toucher pour le retirer" libelleInactif="Préparer ce sort" onClick={preparer} />}
      </>}>
      {info && (
        <div className="info-ligne" role="status">
          <span>{info}
            {info.includes('repos long') && (
              <button className="lien" onClick={() => { modifier((q) => ({ ...q, preparationOuverte: true })); setInfo('Préparation ouverte : touche à nouveau le livre.') }}>
                Le MJ l’autorise : changer quand même
              </button>
            )}
          </span>
        </div>
      )}
      <Calcul lignes={[
        { libelle: 'Incantation', valeur: libelleCout(s.incantation) }, { libelle: 'Portée', valeur: s.portee },
        { libelle: 'Composantes', valeur: s.composantes.replace(/\s*\(.*$/, '') },
        ...(materiel(s.composantes) ? [{ libelle: 'Matériel', valeur: materiel(s.composantes)!, texte: true }] : []),
        { libelle: 'Durée', valeur: s.duree },
      ]} />
      {s.calcul.type === 'sauvegarde' && <p>La cible fait un jet de sauvegarde de <b>{NOM_CARAC[s.calcul.carac as Carac]}</b> contre ton <b>DD {inc.dd}</b>.</p>}
      {prepare && s.niveau > 0 && !lance && dispo.length > 1 && (
        <Segmente libelle="Niveau d’emplacement" valeur={niv} onChange={setNiv} options={dispo.map((d) => ({ id: String(d.niveau), libelle: `Niv. ${d.niveau}` }))} />
      )}
      {!prepare ? (
        <p className="doux">Prépare ce sort pour pouvoir le lancer.</p>
      ) : lance || s.niveau === 0 ? (
        <>
          {lance && <p className="ok">Sort lancé{s.niveau > 0 ? ` (emplacement niv. ${niv})` : ''}.{s.concentration ? ' Concentration en cours.' : ''}</p>}
          {s.calcul.type === 'attaque' && <JetD20 libelle="Attaque de sort" bonus={inc.attaque} />}
          {e.degats && <JetDes formule={e.degats} libelle={`Dégâts ${e.typeDegats}`} critique={s.calcul.type === 'attaque'} />}
          {e.soins && <JetDes formule={e.soins} libelle="PV rendus" />}
        </>
      ) : (
        <div className="grille-1">
          <Bouton variante="plein" large desactive={!dispo.length} onClick={() => lancerSort(true)}>
            {dispo.length ? `Lancer (emplacement niv. ${niv})` : 'Plus d’emplacement disponible'}
          </Bouton>
          {gratuit && <Bouton large onClick={() => lancerSort(false)}>Lancer gratuitement (1 fois par repos long)</Bouton>}
          {(e.soins || e.degats) && <p className="doux">Effet au niveau {niv} : {e.soins ? `${e.soins} PV` : `${e.degats} ${e.typeDegats}`}{e.soins && p.niveaux[0].sousClasse ? ' (Disciple de la Vie compris)' : ''}.</p>}
        </div>
      )}
      <TexteDuSort id={s.id} />
    </Feuille>
  )
}

const PHRASE_MOD = (v: number) => `${v} − 10 = ${v - 10}, divisé par 2 et arrondi vers le bas : ${signe(modificateur(v))}.`

export function FeuilleCarac({ carac, onFermer }: Fermer & { carac: Carac }) {
  const p = usePerso()
  const v = valeurs(p)[carac]
  const bonus = p.origine.bonus[carac] ?? 0
  const js = sauvegardes(p, sauvegardesClasse())[carac]
  const [jet, setJet] = useState<'test' | 'js'>('test')
  return (
    <Feuille titre={NOM_CARAC[carac]} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: 'Tableau standard', valeur: String(p.caracteristiques[carac]) }, ...(bonus ? [{ libelle: `Acolyte +${bonus}`, valeur: `+${bonus}` }] : []),
        { libelle: 'Valeur', valeur: String(v) }]} total={{ libelle: 'Modificateur', valeur: signe(modificateur(v)) }} />
      <p className="doux">{PHRASE_MOD(v)}</p>
      <Segmente libelle="Jet" valeur={jet} onChange={setJet} options={[{ id: 'test', libelle: 'Test' }, { id: 'js', libelle: `Sauvegarde${js.maitrise ? ' (maîtrisée)' : ''}` }]} />
      <JetD20 key={jet} libelle={jet === 'js' ? `JS ${NOM_CARAC[carac]}` : NOM_CARAC[carac]} bonus={jet === 'js' ? js.bonus : modificateur(v)} />
      {jet === 'js' && <p className="doux">JS = jet de sauvegarde : tu résistes à un effet. {js.maitrise ? `Ta classe le maîtrise : bonus de maîtrise ${signe(bonusMaitrise(niveauTotal(p)))} ajouté.` : ''}</p>}
    </Feuille>
  )
}

export function FeuilleCompetence({ c, onFermer }: Fermer & { c: LigneCompetence }) {
  const p = usePerso()
  const mod = modificateur(valeurs(p)[c.carac])
  const pb = bonusMaitrise(niveauTotal(p))
  return (
    <Feuille titre={c.nom} sousTitre={`${c.carac.toUpperCase()}${c.maitrise ? ` · maîtrisée (${c.source})` : ''}`} onFermer={onFermer}>
      <Calcul lignes={[{ libelle: NOM_CARAC[c.carac], valeur: signe(mod) }, ...(c.maitrise ? [{ libelle: 'Maîtrise', valeur: signe(pb) }] : []),
        ...(c.expertise ? [{ libelle: 'Expertise', valeur: signe(pb) }] : [])]} total={{ libelle: 'Bonus', valeur: signe(c.bonus) }} />
      <JetD20 libelle={c.nom} bonus={c.bonus} />
      <div className="texte-regle">
        <p><b>À quoi elle sert.</b> {COMPETENCES.find((x) => x.id === c.id)?.description}</p>
        <p>Quand le MJ te demande un test de {NOM_CARAC[c.carac]} ({c.nom}), lance un d20 et ajoute ton bonus. Tu réussis si tu atteins le degré de difficulté (DD) qu’il a fixé : 10 facile, 15 moyen, 20 difficile.</p>
        <p>{c.maitrise
          ? `Tu la maîtrises${c.source ? ` (${c.source})` : ''} : ton bonus de maîtrise ${signe(pb)} s’ajoute${c.expertise ? ' deux fois, grâce à l’Expertise' : ''}.`
          : `Tu ne la maîtrises pas : seul ton modificateur de ${NOM_CARAC[c.carac]} compte.`}</p>
        {c.id === 'perception' && <p>Sans même lancer de dé, ta Perception passive (10 + ce bonus) indique ce que tu remarques sans chercher.</p>}
      </div>
    </Feuille>
  )
}

export function FeuilleTexte({ titre, cle, onFermer }: Fermer & { titre: string; cle: string }) {
  return <Feuille titre={titre} onFermer={onFermer}><div className="texte-regle">{textes[cle]}</div></Feuille>
}

export { competencesCalculees }

export function FeuilleConduit({ onFermer }: Fermer) {
  const p = usePerso()
  const modifier = useModifier()
  const cd = conduitDivin(p)
  const inc = incantation(p)
  const [utilise, setUtilise] = useState<string | null>(null)
  const [lire, setLire] = useState<string | null>(null)
  const changer = (restants: number) => modifier((q) => ({ ...q, ressources: { ...q.ressources, 'conduit-divin': cd.total - restants } }))
  return (
    <Feuille titre="Conduit divin" sousTitre={`${cd.restants} sur ${cd.total} · +1 au repos court, tout au repos long`} onFermer={onFermer}>
      <div className="champ-ligne"><span className="etiquette">Charges</span><Pastilles libelle="Conduit divin" total={cd.total} restants={cd.restants} onChange={changer} /></div>
      {optionsConduit(p, inc.dd, inc.mod).map((o) => (
        <div key={o.id} className="option-conduit">
          <div className="option-tete">
            <span><b>{o.nom}</b><small>{o.sous}</small></span>
            <Bouton variante={utilise === o.id ? 'discret' : 'contour'} desactive={cd.restants === 0 && utilise !== o.id}
              onClick={() => { if (utilise !== o.id) { changer(cd.restants - 1); setUtilise(o.id) } }}>{utilise === o.id ? 'Utilisé' : 'Utiliser'}</Bouton>
          </div>
          <p>{o.resume}</p>
          {utilise === o.id && o.des && <JetDes formule={o.des} libelle="Soins ou dégâts" />}
          <button className="lien" onClick={() => setLire(lire === o.id ? null : o.id)}>{lire === o.id ? 'Masquer la règle' : 'Lire la règle'}</button>
          {lire === o.id && <div className="texte-regle">{o.texte}</div>}
        </div>
      ))}
      <p className="doux">Tu choisis l’effet à chaque utilisation. « Utiliser » dépense une charge.{cd.restants === 0 ? ' Plus de charge : repos court ou long.' : ''}</p>
    </Feuille>
  )
}

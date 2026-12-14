// Feuille d'un sort : préparation (RM14), lancement, texte chargé à la demande.
import { useEffect, useState } from 'react'
import { Bascule, Bouton, Calcul, Feuille, Segmente, type Fermer } from '../../composants/ui'
import { JetD20, JetDes } from '../../composants/Lanceur'
import { useModifier, usePerso } from '../../etat/magasin'
import { sort as sortRef, texteSort } from '../../referentiel'
import type { TexteSort } from '../../referentiel/schemas'
import type { Carac } from '../../referentiel/schemas'
import { NOM_CARAC } from '../../regles/caracteristiques'
import { basculerPreparation, depenserEmplacement, effetSort, emplacements, estPrepare, incantation } from '../../regles/sorts'
import { basculerEpingle } from '../../regles/combat'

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

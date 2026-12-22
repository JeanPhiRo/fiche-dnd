// Feuille d'un sort : préparation (RM14), lancement, texte chargé à la demande.
import { useEffect, useState } from 'react'
import { Bascule, Bouton, Calcul, Feuille, Segmente, type Fermer } from '../../composants/ui'
import { JetD20, JetDes } from '../../composants/Lanceur'
import { sourceRelance1 } from '../../regles/effets'
import { useModifier, usePerso } from '../../etat/magasin'
import { pageDe, sort as sortRef, sourceDe, texteSort } from '../../referentiel'
import type { TexteSort } from '../../referentiel/schemas'
import type { Carac } from '../../referentiel/schemas'
import { NOM_CARAC } from '../../regles/caracteristiques'
import { aGrimoire, retirerDuGrimoire, CARACS_ORIGINE, caracOrigineFixee, choisirCaracOrigine, basculerPreparation, classeDuSort, classesPossibles, aDiscipleDeLaVie, depenserEmplacement, effetSort, emplacements, estMulticlasseLanceur, estPrepare, fixerPreparations, gratuitDisponible, incantationPour, preparation, sortsDOrigine, utiliserGratuit } from '../../regles/sorts'
import { classes } from '../../referentiel'
import { basculerEpingle } from '../../regles/combat'
import { misEnForme } from '../../composants/TexteMisEnForme'


const libelleCout = (t: string) => t.replace(/^action Bonus/i, 'Action bonus').replace(/^action/i, 'Action').replace(/^réaction/i, 'Réaction')

// Le texte arrive un instant après l'ouverture (fichier chargé à la demande, puis gardé en mémoire).

function useTexteSort(id: string) {
  // undefined : en cours de chargement ; null : pas de texte (pack ou Mes contenus sans texte recopié).
  const [t, setT] = useState<TexteSort | null | undefined>(undefined)
  useEffect(() => {
    let actif = true
    setT(undefined)
    texteSort(id).then((x) => { if (actif) setT(x ?? null) })
    return () => { actif = false }
  }, [id])
  return t
}

function TexteDuSort({ t, id }: { t: TexteSort | null | undefined; id: string }) {
  const src = sourceDe(id)
  // Retour JeanPhi du 2026-12-21 : « Pack » ou « SRD » passe dans la ligne Manuel ; seul un sort créé par toi le dit ici.
  const ref = src !== 'srd' && src !== 'pack' && <p className="doux">Créé par toi dans Mes contenus</p>
  if (t === undefined) return <div className="texte-regle doux" aria-busy="true">Chargement du texte…</div>
  if (t === null) return <>{ref}<p className="doux">Pas de texte : recopie-le depuis ton livre dans Plus › Mes contenus (« Copier dans Mes contenus »).</p></>
  return (
    <>
      {ref}
      <div className="texte-regle">{misEnForme(t.texte)}</div>
      {t.niveauSuperieur && <div className="texte-regle">{misEnForme(`**Emplacement de niveau supérieur :** ${t.niveauSuperieur}`)}</div>}
      {t.ameliorationMineure && <div className="texte-regle">{misEnForme(`**Amélioration de sort mineur :** ${t.ameliorationMineure}`)}</div>}
    </>
  )
}

export function FeuilleSort({ id, onFermer }: Fermer & { id: string }) {
  const p = usePerso()
  const modifier = useModifier()
  const s = sortRef(id)!
  const texte = useTexteSort(id)
  const perso = p.sorts.find((x) => x.ref === id)
  const origine = sortsDOrigine(p).find((x) => x.ref === id)
  const prepare = s.niveau === 0 || estPrepare(p, id) || !!origine
  const toujours = perso?.toujours || !!origine
  // Lot 9 : un occultiste multiclassé a deux sortes d'emplacements au même niveau (clé « 3p » pour le pacte).
  const cle = (e: { niveau: number; pacte?: boolean }) => `${e.niveau}${e.pacte ? 'p' : ''}`
  const dispo = emplacements(p).filter((e) => e.niveau >= s.niveau && e.restants > 0)
  const avecPacte = dispo.some((e) => e.pacte) && dispo.some((e) => !e.pacte)
  const [nivCle, setNiv] = useState(dispo[0] ? cle(dispo[0]) : String(s.niveau))
  const niv = String(parseInt(nivCle, 10))
  const pacteChoisi = avecPacte ? nivCle.endsWith('p') : undefined
  // Lot 9 (RM70) : un sort des listes de deux classes se prépare pour l'une ou l'autre ; par défaut, celle qui a de la place.
  const multi = estMulticlasseLanceur(p)
  const possibles = classesPossibles(p, id)
  const [classePrep, setClassePrep] = useState(possibles.find((c) => { const x = preparation(p, c); return x.prepares < x.limite }) ?? possibles[0])
  const classeSort = classeDuSort(p, id)
  const [lance, setLance] = useState<false | 'emplacement' | 'gratuit'>(false)
  const [info, setInfo] = useState<string | null>(null)
  const [infoAlerte, setInfoAlerte] = useState(false)
  const page = pageDe(id)
  const [mj, setMj] = useState(false)
  const inc = incantationPour(p, id)
  const e = effetSort(p, s, Number(niv))
  const gratuit = gratuitDisponible(p, id)
  const idLigne = `sort:${id}`
  const epingle = p.favoris.epingles.includes(idLigne)
  const preparer = () => {
    const r = basculerPreparation(p, id, estPrepare(p, id) ? undefined : classePrep)
    setMj(!r.ok && !!r.mj)
    setInfoAlerte(!r.ok)
    if (r.ok) { modifier(() => r.perso); setInfo(estPrepare(r.perso, id) ? 'Sort préparé.' : 'Sort retiré de tes sorts préparés.') }
    else setInfo(r.raison)
  }
  const lancerSort = (avecEmplacement: boolean) => {
    // La journée commence : la liste des sorts préparés se fige jusqu'au prochain repos long (lot 9 : pour chaque classe).
    modifier((q0) => {
      const q = avecEmplacement ? q0 : utiliserGratuit(q0, id)
      return fixerPreparations({
      ...q,
      emplacementsDepenses: avecEmplacement ? (depenserEmplacement(q, Number(niv), pacteChoisi) ?? q.emplacementsDepenses) : q.emplacementsDepenses,
      concentration: s.concentration ? id : q.concentration,
    }, false) })
    setLance(avecEmplacement ? 'emplacement' : 'gratuit')
  }
  return (
    <Feuille titre={s.nom} sousTitre={`${s.niveau === 0 ? 'Sort mineur' : `Niveau ${s.niveau}`} · ${s.ecole}${s.rituel ? ' · rituel' : ''}${s.niveau > 0 ? (prepare ? (toujours ? ' · toujours préparé' : ' · préparé') : ' · non préparé') : ''}`}
      onFermer={onFermer}
      actions={<>
        {prepare && (
          <Bascule nu actif={epingle} icone="epingle" libelleActif="Désépingler de l’écran Combat" libelleInactif="Épingler sur l’écran Combat"
            onClick={() => { modifier((q) => basculerEpingle(q, idLigne)); setInfoAlerte(false); setInfo(epingle ? 'Retiré des épinglés de l’écran Combat.' : 'Épinglé sur l’écran Combat.') }} />
        )}
        {s.niveau > 0 && !origine && <Bascule actif={prepare} icone="livre" libelleActif="Préparé : toucher pour le retirer" libelleInactif="Préparer ce sort" onClick={preparer} />}
      </>}>
      {info && (
        <div className={`info-ligne${infoAlerte ? ' info-alerte' : ''}`} role="status">
          <span>{info}
            {mj && (
              <button className="lien" onClick={() => { modifier((q) => fixerPreparations(q, true)); setMj(false); setInfoAlerte(false); setInfo('Préparation ouverte : touche à nouveau le livre.') }}>
                Le MJ l’autorise : changer quand même
              </button>
            )}
          </span>
        </div>
      )}
      {origine && (
        <>
          <p className="doux">Caractéristique d’incantation de tes sorts « {origine.nomSource} » : {NOM_CARAC[inc.carac]}, DD {inc.dd}, attaque {inc.attaque >= 0 ? '+' : '−'}{Math.abs(inc.attaque)}.</p>
          {!caracOrigineFixee(p, origine.cle) && <Segmente libelle={`Caractéristique d’incantation (${origine.nomSource})`} valeur={inc.carac}
            onChange={(c) => modifier((q) => choisirCaracOrigine(q, origine.cle, c))}
            options={CARACS_ORIGINE.map((c) => ({ id: c, libelle: NOM_CARAC[c] }))} />}
        </>
      )}
      {multi && !origine && s.niveau > 0 && !prepare && possibles.length > 1 && (
        <Segmente libelle="Préparer comme" valeur={classePrep} onChange={setClassePrep}
          options={possibles.map((c) => ({ id: c, libelle: classes[c]?.nom ?? c }))} />
      )}
      {multi && !origine && classeSort && <p className="doux">Sort de {classes[classeSort]?.nom} : {NOM_CARAC[inc.carac]}, DD {inc.dd}, attaque {inc.attaque >= 0 ? '+' : '−'}{Math.abs(inc.attaque)}.</p>}
      <Calcul lignes={[
        { libelle: 'Incantation', valeur: libelleCout(s.incantation) }, { libelle: 'Portée', valeur: s.portee },
        { libelle: 'Composantes', valeur: s.composantes },
        ...(texte?.materiel ? [{ libelle: 'Matériel', valeur: texte.materiel, texte: true }] : []),
        { libelle: 'Durée', valeur: s.duree },
        // Retour JeanPhi du 2026-12-21 : la page du Manuel des joueurs (fournie par le pack privé).
        ...(page ? [{ libelle: 'Manuel', valeur: `p. ${page} · ${sourceDe(id) === 'pack' ? 'Pack' : 'SRD'}` }] : []),
      ]} leger />
      {s.calcul.type === 'sauvegarde' && <p>La cible fait un jet de sauvegarde de <b>{NOM_CARAC[s.calcul.carac as Carac]}</b> contre ton <b>DD {inc.dd}</b>.</p>}
      {prepare && s.niveau > 0 && !lance && dispo.length > 1 && (
        <Segmente libelle="Niveau d’emplacement" valeur={nivCle} onChange={setNiv} options={dispo.map((d) => ({ id: cle(d), libelle: <>Niv. {d.niveau}{avecPacte && d.pacte ? ' (pacte)' : ''}<small className="segmente-detail">{d.restants} restant{d.restants > 1 ? 's' : ''}</small></> }))} />
      )}
      {!prepare ? null : lance || s.niveau === 0 ? (
        <>
          {lance && <p className="ok">Sort lancé{lance === 'gratuit' ? (origine?.aVolonte ? ' à volonté, sans emplacement' : ' gratuitement (revient au prochain repos long)') : s.niveau > 0 ? ` (emplacement niv. ${niv})` : ''}.{s.concentration ? ' Concentration en cours.' : ''}</p>}
          {s.calcul.type === 'attaque' && <JetD20 nom={s.nom} libelle="Attaque de sort" bonus={inc.attaque} jet="attaque" />}
          {e.degats && <JetDes nom={s.nom} formule={e.degats} libelle={e.rayons ? `Dégâts ${e.typeDegats}, par rayon (${e.rayons} rayons)` : `Dégâts ${e.typeDegats}`} critique={s.calcul.type === 'attaque'} />}
          {e.soins && <JetDes nom={s.nom} formule={e.soins} libelle="PV rendus" relance1={sourceRelance1(p)} />}
        </>
      ) : (
        <div className="grille-1">
          {(emplacements(p).length > 0 || !origine) && !origine?.aVolonte && (
            <Bouton variante="plein" large desactive={!dispo.length} onClick={() => lancerSort(true)}>
              {dispo.length ? `Lancer (emplacement niv. ${niv})` : 'Plus d’emplacement disponible'}
            </Bouton>
          )}
          {origine?.gratuit && !gratuit && <p className="doux">Lancer gratuit déjà utilisé : il revient au prochain repos long.</p>}
          {gratuit && <Bouton large variante={origine?.aVolonte ? 'plein' : undefined} onClick={() => lancerSort(false)}>{origine?.aVolonte ? 'Lancer (à volonté, sans emplacement)' : 'Lancer gratuitement (1 fois par repos long)'}</Bouton>}
          {(e.soins || e.degats) && <p className="doux">Effet au niveau {niv} : {e.soins ? `${e.soins} PV` : `${e.rayons ? `${e.rayons} rayons de ` : ''}${e.degats} ${e.typeDegats}`}{e.soins && aDiscipleDeLaVie(p) ? ' (Disciple de la Vie compris)' : ''}.</p>}
        </div>
      )}
      <TexteDuSort t={texte} id={id} />
      {aGrimoire(p) && (p.grimoire ?? []).includes(id) && !toujours && (
        <button className="lien" onClick={() => { modifier((q) => retirerDuGrimoire(q, id)); onFermer() }}>Retirer de mon grimoire</button>
      )}
    </Feuille>
  )
}

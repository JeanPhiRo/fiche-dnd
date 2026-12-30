// Lot 4 : l'assistant de montée de niveau (maquettes 11a à 11h). Chargé seulement quand on l'ouvre.
// Annonce, puis seulement les étapes du niveau atteint, puis le récapitulatif « avant → après ».
import { useEffect, useState, type ReactNode } from 'react'
import { Bouton, Calcul, Carte, Compteur, Ligne, Segmente } from '../../composants/ui'
import { AssistantEtapes, BarreAction, CarteAvantApres } from '../../composants/structure'
import { BlocChoix, CarteOption, PuceChoix } from '../../composants/formulaires'
import { SousEcran } from '../../composants/EnTete'
import { basculerRegle, ReglesALire, TexteRegle, useTexte } from '../../composants/TexteRegle'
import DESCRIPTIONS from '../../../referentiel/textes/descriptions-creation.json'
import { depot, lancer, noterLancer, useMagasin, useModifier, usePerso } from '../../etat/magasin'
import type { Personnage } from '../../donnees/personnage'
import { arme, classes, competences as COMPETENCES, dons, sort, sousClasses } from '../../referentiel'
import type { Carac } from '../../referentiel/schemas'
import { CARACS, maitriseDe, modificateur, NOM_CARAC, niveauTotal, signe, valeurs } from '../../regles/caracteristiques'
import { bottesMax, critiqueSur, nombreAttaques } from '../../regles/combat'
import { pvMax } from '../../regles/defense'
import { conduitDivin } from '../../regles/repos'
import { aPacte, classesLanceuses, estLanceur, incantation, preparation, sortsMineursMax, texteEmplacements } from '../../regles/sorts'
import { maitrisesEquipement } from '../../regles/defense'
import { classesPourMontee, gainsMulticlasse } from '../../regles/multiclassage'
import { libelleClasses } from '../../regles/identite'
import { DESCRIPTION_CLASSE } from '../creation/descriptionsClasses'
import {
  augmentationDuDon, besoinsMontee, choixVide, copieDe, deLEcole, etapesMontee, manqueMontee, monterNiveau, pvDuNiveau, sortsDeSousClasse,
  type Besoins, type ChoixMontee, type Etape,
} from '../../regles/montee'
import { Apercu, type Vu } from '../creation/Apercu'
import '../creation/creation.css'
import './montee.css'

const TITRES: Record<Exclude<Etape, 'recap'>, string> = { classe: 'Classe', pv: 'Points de vie', 'sous-classe': 'Sous-classe', amelioration: 'Amélioration', choix: 'Choix de classe', sorts: 'Sorts' }
const nomSort = (id: string) => sort(id)?.nom ?? id
const nomDon = (id: string) => dons[id]?.nom ?? id
const parNom = (nom: (id: string) => string) => (a: string, b: string) => nom(a).localeCompare(nom(b), 'fr')
const basculer = (liste: string[], id: string, max: number) => (liste.includes(id) ? liste.filter((x) => x !== id) : liste.length < max ? [...liste, id] : liste)

type Props = { p: Personnage; b: Besoins; ch: ChoixMontee; changer: (m: Partial<ChoixMontee>) => void }

export default function Montee() {
  const p = usePerso()
  const modifier = useModifier()
  const { montee, fermerMontee } = useMagasin()
  const [etape, setEtape] = useState(-1) // -1 : annonce
  const [ch, setCh] = useState<ChoixMontee>(choixVide)
  const changer = (m: Partial<ChoixMontee>) => setCh((x) => ({ ...x, ...m }))
  const b = besoinsMontee(p, ch)
  const etapes = etapesMontee(b)
  const courante = etape >= 0 ? etapes[etape] : null
  const raison = courante && courante !== 'recap' ? manqueMontee(p, b, courante, ch) : null
  const aller = (n: number) => { setEtape(n); window.scrollTo(0, 0) }
  const cible = montee?.cible ?? b.niveau
  const valider = async () => {
    const q = monterNiveau(p, ch)
    await depot.garderCopie(copieDe(p))
    modifier(() => q)
    if (niveauTotal(q) < cible) { setCh(choixVide()); aller(-1) } else fermerMontee()
  }

  return (
    // Retour JeanPhi du 2026-12-21 : comme la création, le bouton d'action est en haut, dans la bande figée ; les étapes défilent.
    <SousEcran titre={`Niveau ${b.niveau}`} onRetour={fermerMontee}
      avantFixe={etape >= 0 ? <AssistantEtapes etapes={etapes.filter((e) => e !== 'recap').map((e) => TITRES[e as Exclude<Etape, 'recap'>])} actuelle={courante === 'recap' ? 'recap' : etape} prefixe={`Niveau ${b.niveau}`} /> : undefined}
      fixe={<><BarreAction haut libelle={etape === -1 ? 'Commencer' : courante === 'recap' ? `Valider le niveau ${b.niveau}` : 'Continuer'}
        // Retour JeanPhi du 2026-12-21 : à l'étape PV, la phrase reste affichée quel que soit le mode choisi.
        desactive={!!raison} raison={raison && courante !== 'pv' ? raison : undefined}
        onClick={courante === 'recap' ? () => void valider() : () => aller(etape + 1)} onRetour={etape >= 0 ? () => aller(etape - 1) : undefined} />
        {courante === 'pv' && <p className="doux">Choisis comment gagner tes points de vie.</p>}</>}>
      <div className="pile creation montee">
        {etape === -1 && <Annonce p={p} b={b} cible={cible} />}
        {courante === 'classe' && <EtapeClasse p={p} b={b} ch={ch} changer={changer} choisir={(classe) => setCh({ ...choixVide(), classe })} />}
        {courante === 'pv' && <EtapePV p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'sous-classe' && <EtapeSousClasse p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'amelioration' && <EtapeAmelioration p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'choix' && <EtapeChoix p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'sorts' && <EtapeSorts p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'recap' && <Recapitulatif p={p} b={b} ch={ch} changer={changer} />}
        {courante === 'recap' && <p className="doux centre">Tu pourras annuler cette montée pendant 30 jours, depuis Mes personnages.</p>}
      </div>
    </SousEcran>
  )
}

// ---------- 11a Annonce ----------
function Annonce({ p, b, cible }: { p: Personnage; b: Besoins; cible: number }) {
  const [lire, setLire] = useState<string | null>(null)
  const c = classes[b.classe]
  const etapes = etapesMontee(b).filter((e) => e !== 'pv' && e !== 'recap' && e !== 'classe').map((e) => TITRES[e as Exclude<Etape, 'recap'>].toLowerCase())
  // Lot 9 : avec le multiclassage, la classe se choisit d'abord ; l'annonce reste générale.
  return (
    <>
      <Carte titre={b.choixClasse ? `Niveau ${b.niveau}` : `${c.nom} niveau ${b.niveauClasse}`} droite={cible > b.niveau ? `objectif : niveau ${cible}` : undefined}>
        <p>{p.nom} passe au niveau {b.niveau}.{maitriseDe(p) !== 2 + Math.floor((b.niveau - 1) / 4) ? ` Ton bonus de maîtrise passe à ${signe(2 + Math.floor((b.niveau - 1) / 4))}.` : ''}</p>
        <p className="doux">{b.choixClasse ? 'Tu choisis d’abord la classe qui progresse : une des tiennes, ou une nouvelle (multiclassage). Puis tu' : 'Tu'} gagnes des points de vie{!b.choixClasse && etapes.length ? `, puis tu choisis : ${etapes.join(', ')}` : ''}. Rien n’est enregistré avant le récapitulatif.</p>
      </Carte>
      {!b.choixClasse && b.aptitudes.length > 0 && (
        <Carte titre="Ce que le niveau t’apporte">
          {b.aptitudes.map((a) => (
            <div key={a.cle}>
              <Ligne titre={a.nom} sous={lire === a.cle ? 'Masquer la règle' : 'Lire la règle'} onClick={(e) => basculerRegle(e.currentTarget, lire !== a.cle, () => setLire(lire === a.cle ? null : a.cle))} />
              {lire === a.cle && <TexteRegle regle={{ cle: a.cle }} />}
            </div>
          ))}
        </Carte>
      )}
    </>
  )
}

// ---------- 21a Classe (lot 9, multiclassage) ----------
// Tes classes d'abord, puis les autres. Une classe impossible est grisée avec sa raison (RM69).
function EtapeClasse({ p, b, ch, choisir }: Props & { choisir: (classe: string) => void }) {
  const choisie = ch.classe ?? p.niveaux[0].classe
  const liste = classesPourMontee(p)
  const possibles = liste.filter((x) => x.possible).sort((x, y) => Number(y.classe === choisie) - Number(x.classe === choisie))
  const impossibles = liste.filter((x) => !x.possible)
  return (
    <>
      {possibles.map((x) => (
        <CarteOption key={x.classe} nom={x.actuelle ? `${x.nom} ${x.niveau} → ${x.niveau + 1}` : `${x.nom} (nouvelle classe)`} choisie={x.classe === choisie}
          onClick={() => { if (x.classe !== choisie) { choisir(x.classe); window.scrollTo(0, 0) } }}
          resume={x.actuelle ? 'Continuer cette classe.' : DESCRIPTION_CLASSE[x.classe]}
          titreDonne={x.actuelle ? undefined : 'Ce que tu gagnes'} donne={x.actuelle ? undefined : gainsMulticlasse(x.classe)}
          suite={x.classe === choisie && b.aptitudes.length > 0 && (
            <ReglesALire nu titre={`Niveau ${b.niveauClasse} : ${x.nom}`} regles={b.aptitudes.map((a) => ({ nom: a.nom, famille: 'classes' as const, cle: a.cle }))} />
          )} />
      ))}
      {impossibles.length > 0 && (
        <Carte titre="Pas encore possible">
          <ul className="liste-simple">{impossibles.map((x) => <li key={x.classe}><b>{x.nom}</b> : {x.raison}</li>)}</ul>
          <p className="doux">Multiclassage : 13 dans la caractéristique principale de la nouvelle classe et de chacune de tes classes.</p>
        </Carte>
      )}
    </>
  )
}

// ---------- 11b Points de vie ----------
function EtapePV({ p, b, ch, changer }: Props) {
  type Mode = 'moyenne' | 'jet' | 'vrai-de'
  // Lot 6a : le mode par défaut vient de Réglages › Règles de jeu.
  const pref = useMagasin((e) => e.parametres.pvMontee ?? 'moyenne')
  const [mode, setMode] = useState<Mode>(ch.pv?.mode ?? pref)
  // Un jet de l'app compte : on ne relance pas, même en changeant de mode puis en revenant.
  const [jet, setJet] = useState<number | null>(ch.pv?.mode === 'jet' ? ch.pv.valeur : null)
  useEffect(() => { if (!ch.pv && pref !== 'jet') changer({ pv: { mode: pref, valeur: b.moyenne } }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const choisir = (m: Mode) => {
    setMode(m)
    changer({ pv: m === 'moyenne' ? { mode: m, valeur: b.moyenne } : m === 'vrai-de' ? { mode: m, valeur: b.moyenne } : jet !== null ? { mode: m, valeur: jet } : null })
  }
  const lancerDe = () => { const r = lancer(b.de); noterLancer(`PV de la montée de niveau : d${b.de}`, [r], r); setJet(r); changer({ pv: { mode: 'jet', valeur: r } }) }
  const con = modificateur(valeurs(p).con)
  const gain = ch.pv ? pvDuNiveau(p, ch.pv.valeur) : null
  return (
    <>
      <Segmente libelle="Comment gagner tes PV" valeur={mode} onChange={choisir}
        options={[{ id: 'moyenne', libelle: 'Moyenne' }, { id: 'jet', libelle: 'Lancer' }, { id: 'vrai-de', libelle: 'Mon vrai dé' }]} />
      {mode === 'jet' && jet === null && (
        <Carte>
          <p>Je lance ton d{b.de}. Le résultat compte : on ne relance pas.</p>
          <Bouton variante="plein" large icone="d20" onClick={lancerDe}>Lancer le d{b.de}</Bouton>
        </Carte>
      )}
      {mode === 'vrai-de' && ch.pv?.mode === 'vrai-de' && (
        <Carte titre={`Ton d${b.de}`} droite={<Compteur libelle="Résultat du dé" valeur={ch.pv.valeur} min={1} max={b.de} onChange={(v) => changer({ pv: { mode: 'vrai-de', valeur: v } })} />}>
          <p className="doux">Lance ton dé et indique le résultat.</p>
        </Carte>
      )}
      {ch.pv && gain !== null && (
        <Carte titre="Points de vie gagnés">
          <Calcul lignes={[
            { libelle: ch.pv.mode === 'moyenne' ? `Moyenne du d${b.de} (moitié + 1)` : `Résultat du d${b.de}`, valeur: String(ch.pv.valeur) },
            { libelle: 'Modificateur de Constitution', valeur: signe(con) },
            ...(ch.pv.valeur + con < 1 ? [{ libelle: 'Au moins 1 PV par niveau', valeur: '', texte: true }] : []),
          ]} total={{ libelle: 'PV gagnés', valeur: `+${gain}` }} />
          <div className="pv-avant-apres" aria-label={`PV max : ${pvMax(p)} avant, ${pvMax(p) + gain} après`}>
            <span>PV max</span><span className="chiffre-m">{pvMax(p)} → {pvMax(p) + gain}</span>
          </div>
        </Carte>
      )}
    </>
  )
}

// ---------- 11c Sous-classe ----------
function EtapeSousClasse({ b, ch, changer }: Props) {
  return (
    <>
      {/* Retour JeanPhi du 2026-12-21 : la sous-classe choisie passe en tête, les autres restent dans l'ordre alphabétique. */}
      {[...(b.sousClasse ?? [])].sort((x, y) => Number(y === ch.sousClasse) - Number(x === ch.sousClasse) || (sousClasses[x]?.nom ?? x).localeCompare(sousClasses[y]?.nom ?? y, 'fr')).map((id) => {
        const sc = sousClasses[id]
        return <CarteOption key={id} nom={sc?.nom ?? id} element={id} choisie={ch.sousClasse === id} onClick={() => { changer({ sousClasse: id, prepares: [] }); window.scrollTo(0, 0) }}
          resume={<DescriptionSousClasse id={id} />}
          // Carte choisie : les capacités deviennent touchables (texte complet) ; sinon, simple liste.
          suite={sc && <ReglesALire nu titre="Capacités" regles={sc.aptitudes.map((a) => ({ nom: `Niv. ${a.niveau} · ${a.nom}`, famille: 'classes' as const, cle: `${id}:${a.id}` }))} />}
          titreDonne={ch.sousClasse === id ? undefined : 'Capacités'}
          donne={ch.sousClasse === id ? undefined : (sc?.aptitudes ?? []).map((a) => `Niv. ${a.niveau} · ${a.nom}`)} />
      })}
      <p className="doux">Une autre sous-classe ? Crée-la dans Plus › Mes contenus, ou importe un pack.</p>
    </>
  )
}

// ---------- 11f Amélioration ----------
function EtapeAmelioration({ p, b, ch, changer }: Props) {
  const a = ch.amelioration
  const v = valeurs(p)
  const aug = a ? augmentationDuDon(a.don) : null
  const repartir = aug?.repartir ?? false
  // Par défaut +2 à une ; « +1 à deux » seulement si c'est ce qui était déjà choisi.
  const [mode, setMode] = useState<'deux' | 'un'>(a && a.caracs.length === 2 && a.caracs[0] !== a.caracs[1] ? 'un' : 'deux')
  const resume = (id: string) => {
    const x = augmentationDuDon(id)
    if (id === 'amelioration-de-caracteristique') return '+2 à une caractéristique, ou +1 à deux (maximum 20).'
    const plus = x ? `+1 en ${x.parmi.length === 6 ? 'une caractéristique au choix' : x.parmi.map((c) => NOM_CARAC[c]).join(' ou ')} (maximum ${x.max})` : ''
    return [plus, dons[id]?.categorie === 'epique' ? 'Don épique' : 'Don'].filter(Boolean).join(' · ')
  }
  const puce = (c: Carac) => {
    const nb = a?.caracs.filter((x) => x === c).length ?? 0
    const ajout = repartir && mode === 'deux' ? 2 : 1
    const trop = !nb && aug && v[c] + ajout > aug.max
    return <PuceChoix key={c} libelle={`${NOM_CARAC[c]} ${v[c]}${nb ? ` → ${v[c] + nb}` : ''}`} etat={trop ? 'acquise' : nb ? 'cochee' : 'libre'} raison={`déjà ${v[c]}`}
      onClick={() => {
        if (!a || !aug) return
        if (repartir && mode === 'deux') changer({ amelioration: { ...a, caracs: nb ? [] : [c, c] } })
        else if (repartir) changer({ amelioration: { ...a, caracs: basculer(a.caracs, c, 2) as Carac[] } })
        else changer({ amelioration: { ...a, caracs: nb ? [] : [c] } })
      }} />
  }
  return (
    <>
      {b.amelioration?.epique && <p className="doux">Niveau 19 : un don de faveur épique (il peut monter une caractéristique jusqu’à 30), ou un autre don.</p>}
      <Carte titre="Choisis">
        {[...(b.amelioration?.parmi ?? [])].sort((x, y) => Number(y === a?.don) - Number(x === a?.don)).map((id) => (
          <CarteOption key={id} nom={nomDon(id)} element={id} resume={resume(id)} choisie={a?.don === id}
            onClick={() => { if (a?.don !== id) { changer({ amelioration: { don: id, caracs: [] } }); window.scrollTo(0, 0) } }}
            suite={a?.don === id && aug ? (
              <div className="pile">
                <h3>{repartir ? 'Répartis tes points' : 'Caractéristique à augmenter'}</h3>
                {repartir && <Segmente libelle="Répartition" valeur={mode} onChange={(m) => { setMode(m); changer({ amelioration: { ...a, caracs: [] } }) }}
                  options={[{ id: 'deux', libelle: '+2 à une' }, { id: 'un', libelle: '+1 à deux' }]} />}
                <div className="puces-choix">{(aug.parmi.length ? aug.parmi : CARACS).map(puce)}</div>
              </div>
            ) : undefined} />
        ))}
      </Carte>
    </>
  )
}

// ---------- Choix de classe : options d'aptitude (Impacts bénis), style de combat, bottes d'arme ----------
function EtapeChoix({ b, ch, changer }: Props) {
  const nomArme = (id: string) => arme(id)?.nom ?? id
  return (
    <>
      {b.options.map((o) => (
        <div key={o.id} className="pile">
          <BlocChoix titre={o.nom} choisis={ch.options[o.id] ? 1 : 0} max={1}>
            {o.options.map((x) => <PuceChoix key={x.id} libelle={x.nom} etat={ch.options[o.id] === x.id ? 'cochee' : 'libre'} onClick={() => changer({ options: { ...ch.options, [o.id]: x.id } })} />)}
          </BlocChoix>
          {o.options.filter((x) => x.id === ch.options[o.id] && x.sorts.length > 0).map((x) => (
            <Carte key={x.id} titre={`${x.nom} : sorts toujours préparés`}>
              {x.sorts.map((s) => <p key={s.niveau}><b>Niveau {s.niveau} :</b> {s.ids.map(nomSort).join(', ')}</p>)}
            </Carte>
          ))}
          <TexteRegle regle={{ cle: o.cle }} />
        </div>
      ))}
      {b.donStyle && (
        <BlocChoix titre="Style de combat supplémentaire" choisis={ch.donStyle ? 1 : 0} max={1}>
          {b.donStyle.map((x) => <PuceChoix key={x} libelle={nomDon(x)} etat={ch.donStyle === x ? 'cochee' : 'libre'} onClick={() => changer({ donStyle: x })} />)}
        </BlocChoix>
      )}
      {b.bottes && (
        <BlocChoix titre={`Bottes d’arme : ${b.bottes.nombre} de plus`} choisis={ch.bottes.length} max={b.bottes.nombre}>
          {[...b.bottes.parmi].sort(parNom(nomArme)).map((x) => <PuceChoix key={x} libelle={`${nomArme(x)} · ${arme(x)?.botte ?? ''}`} etat={ch.bottes.includes(x) ? 'cochee' : 'libre'}
            onClick={() => changer({ bottes: basculer(ch.bottes, x, b.bottes!.nombre) })} />)}
        </BlocChoix>
      )}
      {b.competences.map((c) => {
        const pris = ch.competences?.[c.source] ?? []
        return (
          <div key={c.source} className="pile">
            <BlocChoix titre={`${c.nom} : ${c.nombre} compétence${c.nombre > 1 ? 's' : ''}`} choisis={pris.length} max={c.nombre}>
              {[...c.parmi].sort(parNom(nomCompetence)).map((x) => <PuceChoix key={x} libelle={nomCompetence(x)} etat={pris.includes(x) ? 'cochee' : 'libre'}
                onClick={() => changer({ competences: { ...ch.competences, [c.source]: basculer(pris, x, c.nombre) } })} />)}
            </BlocChoix>
            {c.cle && <TexteRegle regle={{ cle: c.cle }} />}
          </div>
        )
      })}
      {b.multiples.map((m) => <BlocMultiples key={m.id} m={m} classe={b.classe} ch={ch} changer={changer} />)}
      {b.expertise && (
        <BlocChoix titre={`Expertise : ${b.expertise.nombre} compétences`} choisis={ch.expertises?.length ?? 0} max={b.expertise.nombre}>
          <p className="doux">Ta maîtrise compte double sur ces compétences. Seules celles que tu maîtrises sont proposées.</p>
          {[...b.expertise.parmi].sort(parNom(nomCompetence)).map((x) => <PuceChoix key={x} libelle={nomCompetence(x)} etat={ch.expertises?.includes(x) ? 'cochee' : 'libre'}
            onClick={() => changer({ expertises: basculer(ch.expertises ?? [], x, b.expertise!.nombre) })} />)}
        </BlocChoix>
      )}
    </>
  )
}
const nomCompetence = (id: string) => COMPETENCES.find((c) => c.id === id)?.nom ?? id

// Lot 8b (RM56) : métamagies, manifestations. On garde ses options, on en ajoute, et on peut en remplacer une.
function BlocMultiples({ m, classe, ch, changer }: { m: Besoins['multiples'][number]; classe: string; ch: ChoixMontee; changer: (x: Partial<ChoixMontee>) => void }) {
  const [vu, setVu] = useState<Vu | null>(null)
  const pris = ch.multiples?.[m.id] ?? m.actuels
  const erreur = m.erreur(pris)
  const basculerOption = (id: string) => {
    const liste = pris.includes(id) ? pris.filter((x) => x !== id) : pris.length < m.nombre ? [...pris, id] : pris
    changer({ multiples: { ...(ch.multiples ?? {}), [m.id]: liste } })
  }
  return (
    <BlocChoix titre={`${m.nom} : ${m.nombre - m.actuels.length} de plus`} choisis={pris.length} max={m.nombre}
      aide={m.actuels.length ? 'Tu peux aussi en remplacer une : décoche-la, puis choisis-en une autre.' : undefined}
      pied={<>{vu && <Apercu vu={vu} onFermer={() => setVu(null)} />}{pris.length === m.nombre && erreur && <p className="erreur-choix">{erreur}</p>}</>}>
      {m.options.map((o) => {
        const raison = o.grise // recalculé avec la liste en cours : une option peut en ouvrir une autre
        const coche = pris.includes(o.id)
        return <PuceChoix key={o.id} libelle={o.cout ? `${o.nom} · ${o.cout} pt${o.cout > 1 ? 's' : ''}` : o.nom} etat={coche ? 'cochee' : raison ? 'acquise' : 'libre'} raison={raison}
          onClick={() => { setVu({ type: 'option', cle: `${classe}:${o.id}`, nom: o.nom, entier: true }); basculerOption(o.id) }} />
      })}
    </BlocChoix>
  )
}

// Description courte : écrite pour l'app (SRD) ou venue du pack (« sous-classe:description »).
function DescriptionSousClasse({ id }: { id: string }) {
  const t = useTexte('classes', `${id}:description`)
  return <>{(DESCRIPTIONS.sousClasses as Record<string, string>)[id] ?? t ?? ''}</>
}

// ---------- 11g Sorts : on ajoute, on ne retire rien ----------
function EtapeSorts({ p, b, ch, changer }: Props) {
  const n0 = p.niveaux[0]
  const domaine = sortsDeSousClasse(n0.sousClasse ?? ch.sousClasse, n0.sousClasse ? n0.niveau : 0, b.niveauClasse)
  const parNiveau = (a: string, c: string) => (sort(a)?.niveau ?? 0) - (sort(c)?.niveau ?? 0) || nomSort(a).localeCompare(nomSort(c), 'fr')
  return (
    <>
      {domaine.length > 0 && <Carte titre="Ajoutés d’office, toujours préparés"><p>{domaine.map(nomSort).join(', ')}</p></Carte>}
      {b.mineurs && (
        <BlocSorts titre="Sorts mineurs"
          parmi={[...b.mineurs.parmi].sort(parNom(nomSort))} choisis={ch.mineurs} max={b.mineurs.nombre} libelle={nomSort}
          onChange={(mineurs) => changer({ mineurs })} />
      )}
      {b.grimoire && (
        <BlocSorts titre={`Grimoire : ${b.grimoire.nombre} sorts de plus (jusqu’au niveau ${b.niveauSortMax})`}
          aide={b.grimoire.evocation ? `Dont au moins ${b.grimoire.evocation} sort${b.grimoire.evocation > 1 ? 's' : ''} ${deLEcole(b.grimoire.ecole)}, gratuit${b.grimoire.evocation > 1 ? 's' : ''}.` : 'Tu les recopies dans ton grimoire. Tu pourras ensuite les préparer.'}
          parmi={[...b.grimoire.parmi].sort(parNiveau)} choisis={ch.grimoire ?? []} max={b.grimoire.nombre} libelle={(x) => `${nomSort(x)} · niv. ${sort(x)?.niveau}${b.grimoire!.ecole && sort(x)?.ecole === b.grimoire!.ecole ? ` · ${b.grimoire!.ecole}` : ''}`}
          onChange={(grimoire) => changer({ grimoire, prepares: ch.prepares.filter((x) => (p.grimoire ?? []).includes(x) || grimoire.includes(x)) })} />
      )}
      {b.arcanum && (
        <BlocSorts titre={`Arcanum mystique : un sort du ${b.arcanum.niveau}e niveau`} aide="Tu le lances une fois par repos long, sans dépenser d’emplacement."
          parmi={[...b.arcanum.parmi].sort(parNom(nomSort))} choisis={ch.arcanum ? [ch.arcanum] : []} max={1} libelle={nomSort}
          onChange={(ids) => changer({ arcanum: ids[ids.length - 1] })} />
      )}
      {b.prepares && (
        <BlocSorts titre="Sorts à préparer"
          parmi={[...b.prepares.parmi].sort(parNiveau)} choisis={ch.prepares} max={b.prepares.nombre} libelle={(x) => `${nomSort(x)} · niv. ${sort(x)?.niveau}`}
          onChange={(prepares) => changer({ prepares })} />
      )}
    </>
  )
}

// Un bloc de sorts avec, comme à la création, l'aperçu du sort touché (niveau, école, portée, texte).
function BlocSorts({ titre, aide, parmi, choisis, max, libelle, onChange }: {
  titre: string; aide?: string; parmi: string[]; choisis: string[]; max: number; libelle: (id: string) => string; onChange: (ids: string[]) => void
}) {
  const [vu, setVu] = useState<Vu | null>(null)
  return (
    <BlocChoix titre={titre} choisis={choisis.length} max={max} aide={aide} pied={vu && <Apercu vu={vu} onFermer={() => setVu(null)} />}>
      {parmi.map((x) => <PuceChoix key={x} libelle={libelle(x)} etat={choisis.includes(x) ? 'cochee' : 'libre'}
        onClick={() => { setVu({ type: 'sort', id: x, nom: nomSort(x) }); onChange(basculer(choisis, x, max)) }} />)}
    </BlocChoix>
  )
}

// ---------- 11h Récapitulatif ----------
function Recapitulatif({ p, b, ch }: Props) {
  const q = monterNiveau(p, ch, '')
  const lignes: { nom: string; aide?: ReactNode; avant: ReactNode; apres: ReactNode }[] = []
  const si = (nom: string, avant: ReactNode, apres: ReactNode, aide?: string) => { if (String(avant) !== String(apres)) lignes.push({ nom, avant, apres, aide }) }
  si('Niveau', niveauTotal(p), niveauTotal(q))
  // Lot 9 : en multiclassage, les classes et les valeurs de sorts de chaque classe.
  const multi = q.niveaux.length > 1
  if (multi) si('Classes', libelleClasses(p), libelleClasses(q))
  si('PV max', pvMax(p), pvMax(q))
  si('Bonus de maîtrise', signe(maitriseDe(p)), signe(maitriseDe(q)))
  const v0 = valeurs(p), v1 = valeurs(q)
  for (const c of CARACS) si(NOM_CARAC[c], v0[c], v1[c])
  if (estLanceur(q)) {
    const lanceurs = classesLanceuses(q)
    const aussi = (cl: string) => classesLanceuses(p).some((n) => n.classe === cl)
    for (const n of lanceurs) {
      const nom = lanceurs.length > 1 ? ` (${classes[n.classe].nom})` : ''
      const i0 = aussi(n.classe) ? incantation(p, n.classe) : null, i1 = incantation(q, n.classe)
      si(`DD des sorts${nom}`, i0 ? i0.dd : '—', i1.dd)
      si(`Attaque des sorts${nom}`, i0 ? signe(i0.attaque) : '—', signe(i1.attaque))
    }
    si('Emplacements', texteEmplacements(p) || '—', texteEmplacements(q), aPacte(q) ? 'rendus au repos court' : 'par niveau de sort')
    for (const n of lanceurs) {
      const nom = lanceurs.length > 1 ? ` (${classes[n.classe].nom})` : ''
      si(`Sorts mineurs${nom}`, aussi(n.classe) ? sortsMineursMax(p, n.classe) : '—', sortsMineursMax(q, n.classe))
      si(`Sorts préparés${nom}`, aussi(n.classe) ? preparation(p, n.classe).affiche : '—', preparation(q, n.classe).affiche, 'dont toujours préparés')
    }
    for (const r of ['conduit-divin', 'paladin:conduit-divin']) si(r === 'conduit-divin' ? 'Conduit divin' : 'Conduit divin (Paladin)', conduitDivin(p, r).total, conduitDivin(q, r).total, 'utilisations')
  }
  si('Attaques par action', nombreAttaques(p), nombreAttaques(q))
  si('Coup critique', `sur ${critiqueSur(p)}`, `sur ${critiqueSur(q)}`)
  si('Bottes d’arme', bottesMax(p), bottesMax(q))
  // Lot 9 : maîtrises d'une nouvelle classe, nouvelles ou déjà acquises (« Ne change pas », maquette 21b).
  const mc = b.nouvelle ? classes[b.classe].multiclassage : undefined
  const deja = mc ? [...mc.armes.filter((x) => maitrisesEquipement(p, 'armes').includes(x)), ...mc.armures.filter((x) => maitrisesEquipement(p, 'armures').includes(x))] : []
  const gagnees = mc ? [...mc.armes.filter((x) => !deja.includes(x)), ...mc.armures.filter((x) => !deja.includes(x))] : []
  const NOMS_M: Record<string, string> = { guerre: 'armes de guerre', legere: 'armures légères', intermediaire: 'armures intermédiaires', lourde: 'armures lourdes', bouclier: 'boucliers' }
  const nouveaux = [
    ...(b.nouvelle ? [`Nouvelle classe : ${classes[b.classe].nom} (dé de vie d${b.de})`] : []),
    ...(gagnees.length ? [`Maîtrises : ${gagnees.map((x) => NOMS_M[x] ?? x).join(', ')}`] : []),
    ...Object.values(ch.competences ?? {}).flat().length && b.competences.some((c) => c.source === 'multiclassage')
      ? [`Compétence : ${(ch.competences?.multiclassage ?? []).map((x) => COMPETENCES.find((c) => c.id === x)?.nom ?? x).join(', ')}`] : [],
    ...(ch.sousClasse && b.sousClasse ? [`Sous-classe : ${sousClasses[ch.sousClasse]?.nom}`] : []),
    ...b.aptitudes.filter((a) => !['amelioration-de-caracteristique', 'faveur-epique'].includes(a.id)).map((a) => a.nom),
    ...(ch.amelioration && ch.amelioration.don !== 'amelioration-de-caracteristique' ? [`Don : ${nomDon(ch.amelioration.don)}`] : []),
    ...b.options.flatMap((o) => (ch.options[o.id] ? [`${o.nom} : ${o.options.find((x) => x.id === ch.options[o.id])?.nom}`] : [])),
    ...(ch.donStyle ? [`Style de combat : ${nomDon(ch.donStyle)}`] : []),
    ...ch.bottes.map((x) => `Botte d’arme : ${arme(x)?.nom} (${arme(x)?.botte})`),
    ...b.multiples.flatMap((m) => (ch.multiples?.[m.id] ?? m.actuels).filter((x) => !m.actuels.includes(x)).map((x) => `${m.nom} : ${m.options.find((o) => o.id === x)?.nom ?? x}`)),
    ...b.multiples.flatMap((m) => m.actuels.filter((x) => !(ch.multiples?.[m.id] ?? m.actuels).includes(x)).map((x) => `Remplacée : ${m.options.find((o) => o.id === x)?.nom ?? x}`)),
    ...(ch.arcanum ? [`Arcanum mystique : ${nomSort(ch.arcanum)}`] : []),
    ...(ch.grimoire?.length ? [`Grimoire : ${ch.grimoire.map(nomSort).join(', ')}`] : []),
  ]
  const sortsAjoutes = q.sorts.filter((s) => !p.sorts.some((x) => x.ref === s.ref && x.source === s.source)).map((s) => nomSort(s.ref))
  return (
    <>
      <CarteAvantApres lignes={lignes} />
      {nouveaux.length > 0 && <Carte titre="Nouveau"><ul className="liste-simple">{nouveaux.map((n) => <li key={n}>{n}</li>)}</ul></Carte>}
      {sortsAjoutes.length > 0 && <Carte titre="Sorts ajoutés"><p>{sortsAjoutes.join(', ')}</p></Carte>}
      {deja.length > 0 && <Carte titre="Ne change pas"><p>Déjà maîtrisé : {deja.map((x) => NOMS_M[x] ?? x).join(', ')}.</p></Carte>}
    </>
  )
}

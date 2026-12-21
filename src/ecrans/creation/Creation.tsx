// Lot 3 : l'assistant de création (maquettes 10a à 10n). Chargé seulement quand on l'ouvre.
// Le brouillon est enregistré à chaque changement : on peut fermer l'app et reprendre plus tard.
import { useEffect, useMemo, useId, useRef, useState, type ReactNode } from 'react'
import { Bouton, Carte, Compteur, Feuille, Segmente } from '../../composants/ui'
import { CATEGORIES_ARMES } from '../../regles/categories-armes'
import { AssistantEtapes, BarreAction } from '../../composants/structure'
import { BlocChoix, CarteOption, Champ, Interrupteur, ListeDeroulante, PuceChoix } from '../../composants/formulaires'
import { SousEcran } from '../../composants/EnTete'
import { ReglesALire } from '../../composants/TexteRegle'
import { AideAlignement } from '../../composants/AideAlignement'
// Descriptions courtes écrites pour l'app (hors démarrage : l'assistant est chargé à la demande).
import DESCRIPTIONS from '../../../referentiel/textes/descriptions-creation.json'
import { depot, lancer, useMagasin } from '../../etat/magasin'
import { arme, armure, chargerEquipement, classes, competences, dons, especes, historiques, langues, sort } from '../../referentiel'
import type { Carac, LigneEquipement, Objet } from '../../referentiel/schemas'
import { CARACS, competencesCalculees, modificateur, NOM_CARAC, sauvegardes, signe, valeurs } from '../../regles/caracteristiques'
import { attaques, epinglesParDefaut } from '../../regles/combat'
import { classeArmure, initiative, pvMax } from '../../regles/defense'
import { formatMetres, vitesse } from '../../regles/inventaire'
import { incantation } from '../../regles/sorts'
import { seuilXp } from '../../regles/progression'
import {
  BUDGET_POINTS, blocsDeChoix, bloquant, brouillonVide, COUT_POINTS, competencesAcquises, creerPersonnage, lancer4d6, LISTES_INITIE, manque,
  pointsDepenses, sortsDeListe, valeurFinale, valeursAPlacer, type BlocDeChoix, type Brouillon,
  OUTIL_DE_CLASSE, expertisesValides,
} from '../../regles/creation'
import { Apercu, type Vu } from './Apercu'
import './creation.css'

const ETAPES = ['Classe', 'Origine', 'Caractéristiques', 'Choix', 'Détails']
const ALIGNEMENTS = ['Loyal bon', 'Neutre bon', 'Chaotique bon', 'Loyal neutre', 'Neutre', 'Chaotique neutre', 'Loyal mauvais', 'Neutre mauvais', 'Chaotique mauvais']
const TAILLES = { TP: 'Très petite', P: 'Petite', M: 'Moyenne', G: 'Grande' }

const nomComp = (id: string) => competences.find((c) => c.id === id)?.nom ?? id
const nomLangue = (id: string) => langues.find((l) => l.id === id)?.nom ?? id
const nomSort = (id: string) => sort(id)?.nom ?? id
const parNom = (nom: (id: string) => string) => (a: string, b: string) => nom(a).localeCompare(nom(b), 'fr')
const alpha = <T extends { nom: string }>(l: T[]) => [...l].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
// Retour JeanPhi du 2026-12-21 : l'élément choisi passe en tête de la liste, les autres restent dans l'ordre alphabétique.
const choisiEnTete = <T extends { id: string; nom: string }>(l: T[], id?: string | null) => { const a = alpha(l); return id ? [...a.filter((x) => x.id === id), ...a.filter((x) => x.id !== id)] : a }
const basculer = (liste: string[], id: string, max: number) => (liste.includes(id) ? liste.filter((x) => x !== id) : liste.length < max ? [...liste, id] : liste)

export function Creation({ retour, versCombat }: { retour: () => void; versCombat: () => void }) {
  const ouvrir = useMagasin((e) => e.ouvrir)
  const ouvrirMontee = useMagasin((e) => e.ouvrirMontee)
  const [b, setB] = useState<Brouillon | null>(null)
  const [catalogue, setCatalogue] = useState<Objet[]>([])
  const [onglet, setOngletBrut] = useState<OngletOrigine | null>(null)
  const [confirmerRecommencer, setConfirmerRecommencer] = useState(false)
  const [ongletChoix, setOngletChoixBrut] = useState<OngletChoix | null>(null)
  // L'onglet d'Origine est fixé en arrivant sur l'étape, pour ne pas basculer tout seul quand on choisit un historique.
  useEffect(() => { if (b?.etape === 1 && onglet === null) setOngletBrut(b.historique && !b.espece ? 'espece' : 'historique') }, [b, onglet])
  useEffect(() => {
    void depot.parametres().then((p) => setB({ ...brouillonVide(), ...((p.brouillonCreation as Brouillon | undefined) ?? {}) }))
    void chargerEquipement().then(setCatalogue)
  }, [])
  const changer = (m: Partial<Brouillon>) => setB((x) => {
    const n = { ...x!, ...m }
    void depot.changerParametres({ brouillonCreation: n })
    return n
  })
  const outilsConnus = useMemo(() => catalogue.filter((o) => o.type === 'outil').map((o) => o.id), [catalogue])
  // L'onglet de Choix est fixé en arrivant sur l'étape (le premier à compléter), pour ne pas sauter tout seul au suivant.
  useEffect(() => {
    if (b?.etape !== 3 || ongletChoix !== null) return
    const s = sectionsDeChoix(b, blocsDeChoix(b, outilsConnus))
    if (s.length) setOngletChoixBrut((s.find((x) => !x.complet) ?? s[0]).id)
  }, [b, ongletChoix, outilsConnus])
  // Quand une carte est choisie, elle remonte en tête : on remonte l'écran pour la garder sous les yeux.
  const choixCartes = b ? `${b.classe}|${b.historique}|${b.espece}` : ''
  const choixPrecedents = useRef(choixCartes)
  useEffect(() => { if (choixPrecedents.current !== choixCartes) { choixPrecedents.current = choixCartes; window.scrollTo(0, 0) } }, [choixCartes])
  const nomObjet = (id: string) => arme(id)?.nom ?? armure(id)?.nom ?? catalogue.find((o) => o.id === id)?.nom ?? id
  if (!b) return null

  const etape = b.etape
  const ongletOrigine: OngletOrigine = onglet ?? (b.historique && !b.espece ? 'espece' : 'historique')
  const setOnglet = (o: OngletOrigine) => { setOngletBrut(o); window.scrollTo(0, 0) }
  // Retour JeanPhi du 2026-12-21 : l'étape Choix est découpée en onglets, seulement ceux qui concernent ce personnage.
  const sections = etape === 3 ? sectionsDeChoix(b, blocsDeChoix(b, outilsConnus)) : []
  const ongletChoixActuel = sections.find((s) => s.id === ongletChoix)?.id ?? (sections.find((s) => !s.complet) ?? sections[0])?.id
  const setOngletChoix = (o: OngletChoix) => { setOngletChoixBrut(o); window.scrollTo(0, 0) }
  const raison = etape < 5 ? bloquant(b, etape, outilsConnus) : null
  const suivant = () => { changer({ etape: etape + 1 }); setOngletBrut(null); setOngletChoixBrut(null); window.scrollTo(0, 0) }
  const precedent = () => { changer({ etape: etape - 1 }); setOngletBrut(null); setOngletChoixBrut(null); window.scrollTo(0, 0) }
  const creer = async () => {
    const p = creerPersonnage(b, catalogue, `p_${Date.now().toString(36)}`, new Date().toISOString())
    await depot.enregistrer(p)
    await depot.changerParametres({ brouillonCreation: null })
    await ouvrir(p.id)
    versCombat()
    // RM35 : au-delà du niveau 1, les montées s'enchaînent tout de suite, une par niveau.
    if ((b.niveauDepart ?? 1) > 1) ouvrirMontee(b.niveauDepart)
  }
  const recommencer = () => { const n = brouillonVide(); setB(n); setOngletBrut(null); setConfirmerRecommencer(false); window.scrollTo(0, 0); void depot.changerParametres({ brouillonCreation: null }) }

  const libelleAction = etape === 5 ? ((b.niveauDepart ?? 1) > 1 ? `Créer ${b.nom.trim()}, puis monter au niveau ${b.niveauDepart}` : `Créer ${b.nom.trim()}`) : 'Continuer'
  // Retour JeanPhi du 2026-12-20 : en-tête figé (titre, étapes, bouton d'action) ; plus de bouton en bas de l'écran.
  const fixe = (
    <>
      <BarreAction haut libelle={libelleAction} desactive={!!raison || (etape === 5 && !catalogue.length)} raison={raison && etape !== 0 && etape !== 3 && !(etape === 1 && /^(Répartis|Choisis un historique)/.test(raison)) ? raison : undefined /* retours JeanPhi : ni « Choisis une classe », ni « Choisis un historique », ni l'aide du bonus, ni « Encore N choix » (onglets ✓) */}
        extra={(b.classe || b.nom) ? <Bouton variante="danger" onClick={() => setConfirmerRecommencer(true)}>Recommencer</Bouton> : undefined}
        onClick={etape === 5 ? () => void creer() : suivant} onRetour={etape > 0 ? precedent : undefined} />
      {/* Retour JeanPhi du 2026-12-20 : l'aide de l'étape, ses onglets et « Tout recommencer » restent aussi dans l'en-tête figé. */}
      {etape === 3 && sections.length > 1 && ongletChoixActuel && <Segmente libelle="Sections" valeur={ongletChoixActuel} onChange={setOngletChoix}
        options={sections.map((s) => ({ id: s.id, libelle: `${s.nom}${s.complet ? ' ✓' : ''}` }))} />}
      {etape === 1 && <Segmente libelle="Origine" valeur={ongletOrigine} onChange={setOnglet} options={[{ id: 'historique', libelle: `Historique${b.historique ? ' ✓' : ''}` }, { id: 'espece', libelle: `Espèce${b.espece ? ' ✓' : ''}` }]} />}
      {etape === 2 && <Segmente libelle="Méthode" valeur={b.methode} onChange={(m) => changer({ methode: m, base: m === 'points' ? Object.fromEntries(CARACS.map((c) => [c, 8])) : {} })}
        options={[{ id: 'standard', libelle: 'Tableau' }, { id: 'points', libelle: '27 points' }, { id: 'des', libelle: '4d6' }]} />}
      {etape === 2 && b.methode === 'points' && (() => { const reste = BUDGET_POINTS - pointsDepenses(b.base)
        return <p className={`reste-points-entete${reste < 0 ? ' alerte-texte' : ''}`}>Reste {reste} / {BUDGET_POINTS} points</p> })()}
    </>
  )
  return (
    <SousEcran titre="Nouveau personnage" onRetour={retour} avantFixe={<AssistantEtapes etapes={ETAPES} actuelle={etape === 5 ? 'recap' : etape} />} fixe={fixe}>
      <div className="pile creation">
        {etape === 0 && <EtapeClasse b={b} changer={changer} />}
        {etape === 1 && <EtapeOrigine b={b} changer={changer} nomObjet={nomObjet} onglet={ongletOrigine} setOnglet={setOnglet} />}
        {etape === 2 && <EtapeCaracteristiques b={b} changer={changer} />}
        {etape === 3 && <EtapeChoix b={b} changer={changer} outilsConnus={outilsConnus} nomObjet={nomObjet} section={ongletChoixActuel} />}
        {etape === 4 && <EtapeDetails b={b} changer={changer} />}
        {etape === 5 && catalogue.length > 0 && <Recapitulatif b={b} catalogue={catalogue} />}
        {confirmerRecommencer && (
          <Feuille titre="Recommencer la création ?" onFermer={() => setConfirmerRecommencer(false)}
            pied={<div className="grille-2"><Bouton onClick={() => setConfirmerRecommencer(false)}>Garder mes choix</Bouton><Bouton variante="danger" onClick={recommencer}>Tout effacer</Bouton></div>}>
            <p className="doux">Tous tes choix seront effacés{b.nom.trim() ? ` (${b.nom.trim()})` : ''} et tu reviendras à l’étape Classe.</p>
          </Feuille>
        )}
      </div>
    </SousEcran>
  )
}

type OngletOrigine = 'historique' | 'espece'
type OngletChoix = 'capacites' | 'maitrises' | 'sorts' | 'equipement'
const NOM_SECTION: Record<OngletChoix, string> = { capacites: 'Capacités', maitrises: 'Maîtrises', sorts: 'Sorts', equipement: 'Équipement' }
const sectionDuBloc = (x: BlocDeChoix): OngletChoix =>
  x.type === 'equipement' ? 'equipement'
    : ['mineurs', 'prepares', 'grimoire', 'initie'].includes(x.type) ? 'sorts'
      : ['competences', 'outil', 'expertise', 'langues'].includes(x.type) ? 'maitrises' : 'capacites'
// Les sections dans l'ordre, seulement celles qui ont au moins un bloc ; « complet » = plus rien à choisir.
function sectionsDeChoix(b: Brouillon, blocs: BlocDeChoix[]) {
  return (Object.keys(NOM_SECTION) as OngletChoix[]).flatMap((id) => {
    const siens = blocs.filter((x) => sectionDuBloc(x) === id)
    return siens.length ? [{ id, nom: NOM_SECTION[id], complet: siens.every((x) => manque(b, x) === 0) }] : []
  })
}

type Etape = { b: Brouillon; changer: (m: Partial<Brouillon>) => void }

// ---------- 10a Classe ----------
// Description courte de chaque classe, écrite pour l'app (le SRD n'en donne pas).
const DESCRIPTION_CLASSE: Record<string, string> = {
  clerc: 'Le serviteur d’un dieu : il soigne, protège ses alliés et repousse les morts-vivants grâce à la magie divine. Solide en armure, il tient aussi la ligne de front.',
  guerrier: 'Le maître des armes et des armures : il frappe plus souvent et plus fort que tout le monde, encaisse les coups et se relève grâce à son Second souffle.',
  barbare: 'Le combattant porté par sa fureur : en rage, il frappe plus fort et encaisse mieux que personne, même sans armure.',
  moine: 'L’adepte des arts martiaux : rapide, insaisissable, il se bat à mains nues et puise dans ses points de Credo pour des techniques hors du commun.',
  barde: 'L’artiste dont la musique et les mots sont magiques : il inspire ses alliés, touche à toutes les compétences et puise dans une liste de sorts très variée.',
  druide: 'Le gardien de la nature : il lance des sorts tirés des éléments et du monde vivant, et peut prendre la forme d’une bête.',
  paladin: 'Le guerrier lié par un serment sacré : lourdement armé, il soigne par imposition des mains, châtie ses ennemis d’une énergie divine et protège ses alliés de son aura.',
  rodeur: 'Le chasseur des terres sauvages : à l’arc ou à la lame, il traque sa proie marquée par la magie et se déplace partout avec aisance.',
  magicien: 'L’érudit de la magie : il apprend ses sorts dans un grimoire qu’il enrichit sans cesse, et dispose de la plus vaste liste de sorts du jeu.',
  ensorceleur: 'Le lanceur de sorts né avec la magie dans le sang : il puise dans ses points de sorcellerie pour plier ses sorts à sa volonté grâce à la métamagie.',
  occultiste: 'Le lanceur de sorts lié par un pacte à une entité mystérieuse : peu d’emplacements, mais qui reviennent à chaque repos court, et des manifestations occultes qui lui donnent des pouvoirs permanents.',
  roublard: 'L’expert de la discrétion et des compétences : il frappe là où ça fait mal grâce à son attaque sournoise, et se tire de toutes les situations.',
}

function EtapeClasse({ b, changer }: Etape) {
  return (
    <>
      {choisiEnTete(Object.values(classes), b.classe).map((c) => (
        <CarteOption key={c.id} nom={c.nom} choisie={b.classe === c.id}
          suite={<ReglesALire nu titre={`Niveau 1 : ${c.nom}`}
            regles={c.aptitudes.filter((a) => a.niveau === 1).map((a) => ({ nom: a.nom, famille: 'classes' as const, cle: `${c.id}:${a.id}` }))} />}
          onClick={() => changer({ classe: c.id, options: {}, competences: {}, bottes: [], expertises: [], mineurs: [], prepares: [], donStyle: null, equipementClasse: null,
            outils: Object.fromEntries(Object.entries(b.outils).filter(([k]) => !classes[k])) })}
          resume={DESCRIPTION_CLASSE[c.id]}
          titreDonne="Traits de base"
          donne={[`Dé de vie : d${c.deDeVie}`,
            `Caractéristique${c.caracteristiquePrincipale.length > 1 && !c.principaleAuChoix ? 's' : ''} principale${c.caracteristiquePrincipale.length > 1 && !c.principaleAuChoix ? 's' : ''} : ${c.caracteristiquePrincipale.map((x) => NOM_CARAC[x]).join(c.principaleAuChoix ? ' ou ' : ' et ')}`,
            `Jets de sauvegarde : ${c.sauvegardes.map((x) => NOM_CARAC[x]).join(' et ')}`,
            `Armures : ${c.maitrises.armures.map((a) => ({ legere: 'légères', intermediaire: 'intermédiaires', lourde: 'lourdes', bouclier: 'boucliers' })[a] ?? a).join(', ') || 'aucune'}`,
            `Armes : ${c.maitrises.armes.map((a) => CATEGORIES_ARMES[a]?.replace(/^armes /, '') ?? a).join(', ')}`,
            ...(c.maitrises.outils.length ? [`Outils : ${c.maitrises.outils.map((x) => x.replace(/-/g, ' ')).join(', ')}`] : []),
            ...(c.outilAuChoix ? ['Outils : un outil d’artisan ou un instrument de musique, au choix'] : []), ...(c.incantation ? [`Sorts : ${NOM_CARAC[c.incantation.caracteristique]}`] : [])]} />
      ))}
    </>
  )
}

// ---------- 10b / 10e Origine ----------
function EtapeOrigine({ b, changer, nomObjet, onglet, setOnglet }: Etape & { nomObjet: (id: string) => string; onglet: OngletOrigine; setOnglet: (o: OngletOrigine) => void }) {
  const h = b.historique ? historiques[b.historique] : undefined
  const e = b.espece ? especes[b.espece] : undefined
  const deux = Object.entries(b.bonus).find(([, x]) => x === 2)?.[0]
  const mode: '21' | '111' = Object.values(b.bonus).filter((x) => x === 1).length === 3 ? '111' : '21'
  return (
    <>
      {onglet === 'historique' && (
        <>
          {choisiEnTete(Object.values(historiques), b.historique).map((x) => (
            <CarteOption key={x.id} nom={x.nom} element={x.id} choisie={b.historique === x.id}
              onClick={() => changer({ historique: x.id, bonus: {}, equipementHistorique: null, initie: {}, outils: Object.fromEntries(Object.entries(b.outils).filter(([k]) => classes[k])) })}
              resume={x.description ?? (DESCRIPTIONS.historiques as Record<string, string>)[x.id] ?? `Caractéristiques : ${x.caracteristiques.map((c) => NOM_CARAC[c]).join(', ')}`}
              titreDonne="Traits de base"
              donne={[`Don : ${dons[x.don.id]?.nom ?? x.don.id}${x.don.liste ? ` (${x.don.liste})` : ''}`,
                `Compétences : ${x.competences.map(nomComp).join(', ')}`,
                `Outils : ${'ref' in x.outil ? nomObjet(x.outil.ref) : x.outil.choix === 'artisan' ? 'outils d’artisan, au choix' : `${nomObjet(x.outil.choix)}, au choix`}`]}
              suite={h && h.id === x.id && (
                <div>
                  <h3>Bonus de caractéristiques</h3>
                  <Segmente libelle="Répartition" valeur={mode} onChange={(m) => changer({ bonus: m === '111' ? Object.fromEntries(h.caracteristiques.map((c) => [c, 1])) : {} })}
                    options={[{ id: '21', libelle: '+2 et +1' }, { id: '111', libelle: '+1, +1, +1' }]} />
                  {mode === '21' && (
                    <>
                      <p className="etiquette">+2 sur</p>
                      <div className="puces-choix sur-une-ligne">{h.caracteristiques.map((c) => <PuceChoix key={c} libelle={NOM_CARAC[c]} etat={deux === c ? 'cochee' : 'libre'}
                        onClick={() => changer({ bonus: { ...Object.fromEntries(Object.entries(b.bonus).filter(([k, v]) => v === 1 && k !== c)), [c]: 2 } })} />)}</div>
                      <p className="etiquette">+1 sur</p>
                      <div className="puces-choix sur-une-ligne">{h.caracteristiques.map((c) => <PuceChoix key={c} libelle={NOM_CARAC[c]} etat={deux === c ? 'acquise' : b.bonus[c] === 1 ? 'cochee' : 'libre'}
                        onClick={() => changer({ bonus: { ...Object.fromEntries(Object.entries(b.bonus).filter(([, v]) => v === 2)), [c]: 1 } })} />)}</div>
                    </>
                  )}
                </div>
              )} />
          ))}
        </>
      )}
      {onglet === 'espece' && (
        <>
          {choisiEnTete(Object.values(especes), b.espece).map((x) => {
            const lignage = x.traits.find((t) => t.options?.length)
            return (
              <CarteOption key={x.id} nom={x.nom} element={x.id} choisie={b.espece === x.id}
                onClick={() => b.espece !== x.id && changer({ espece: x.id, taille: x.tailles.length === 1 ? (x.tailles[0] as 'P' | 'M') : null, options: Object.fromEntries(Object.entries(b.options).filter(([k]) => !especes[b.espece ?? '']?.traits.some((t) => t.id === k))), donEspece: null, competences: Object.fromEntries(Object.entries(b.competences).filter(([k]) => k === b.classe)) })}
                resume={x.description ?? (DESCRIPTIONS.especes as Record<string, string>)[x.id] ?? x.traits.map((t) => t.nom).join(', ')}
                titreDonne="Traits de base"
                donne={[`Type de créature : ${x.type}`, `Vitesse : ${formatMetres(x.vitesse)}`, `Taille : ${x.tailles.map((t) => TAILLES[t]).join(' ou ')}${x.tailles.length > 1 ? ', au choix' : ''}`]}
                suite={e && e.id === x.id && (
                  <div>
                    {e.tailles.length > 1 && (
                      <>
                        <h3>Taille</h3>
                        <Segmente libelle="Taille" valeur={b.taille ?? ''} onChange={(t) => changer({ taille: t as 'P' | 'M' })} options={e.tailles.map((t) => ({ id: t, libelle: TAILLES[t] }))} />
                      </>
                    )}
                    {lignage && (
                      <>
                        <h3>{lignage.nom}</h3>
                        <div className="pile-serree">
                          {lignage.options!.map((o) => (
                            <CarteOption key={o.id} nom={o.nom} choisie={b.options[lignage.id] === o.id} resume={o.description ?? (DESCRIPTIONS.options as Record<string, string>)[o.id] ?? ''}
                              onClick={() => changer({ options: { ...b.options, [lignage.id]: o.id } })} />
                          ))}
                        </div>
                      </>
                    )}
                    {/* Lot 5 : les traits de l'espèce, à lire avant de choisir. */}
                    <ReglesALire nu titre="Traits spéciaux" regles={e.traits.map((t) => ({ nom: t.nom, famille: 'origines' as const, cle: `${e.id}:${t.id}` }))} />
                  </div>
                )} />
            )
          })}
        </>
      )}
      {onglet === 'historique' && h && !b.espece && <Bouton large onClick={() => setOnglet('espece')}>Choisir l’espèce</Bouton>}
    </>
  )
}

// ---------- 10g à 10j Caractéristiques ----------
// Description courte de chaque caractéristique, écrite pour l'app.
const DESCRIPTION_CARAC: Record<Carac, string> = {
  for: 'Puissance physique : frapper, porter, sauter.',
  dex: 'Agilité et réflexes : esquiver, viser, se faufiler.',
  con: 'Santé et endurance : elle compte dans tes points de vie.',
  int: 'Mémoire, raisonnement et savoir.',
  sag: 'Perception, intuition et volonté.',
  cha: 'Présence et force de caractère : convaincre, impressionner.',
}

// Saisie des 6 vrais totaux de 4d6 : chaque champ garde son texte pendant la frappe (« 1 » puis « 10 ») ;
// seules les valeurs de 3 à 18 sont retenues.
function SaisieTotaux({ onChange }: { onChange: (t: number[]) => void }) {
  const [textes, setTextes] = useState<string[]>(['', '', '', '', '', ''])
  const [focus, setFocus] = useState(-1)
  const id = useId()
  const valide = (t: string) => t !== '' && Number(t) >= 3 && Number(t) <= 18
  return (
    <div className="grille-3">
      {textes.map((t, i) => (
        <div key={i} className={`champ${t !== '' && focus !== i && !valide(t) ? ' champ-erreur' : ''}`}>
          <label htmlFor={`${id}-${i}`}>Total {i + 1}</label>
          <div className="champ-boite"><input id={`${id}-${i}`} inputMode="numeric" value={t} placeholder="3-18" onFocus={() => setFocus(i)} onBlur={() => setFocus(-1)}
            onChange={(e) => { const n = [...textes]; n[i] = e.target.value.replace(/\D/g, '').slice(0, 2); setTextes(n); onChange(n.filter(valide).map(Number)) }} /></div>
        </div>
      ))}
    </div>
  )
}

function EtapeCaracteristiques({ b, changer }: Etape) {
  const valeurs = valeursAPlacer(b)
  const libres = (c: Carac) => {
    const prises = CARACS.filter((x) => x !== c).map((x) => b.base[x])
    const reste = [...valeurs]
    for (const x of prises) { const i = reste.indexOf(x!); if (i >= 0) reste.splice(i, 1) }
    return [...new Set(reste)].sort((x, y) => y - x)
  }
  const lancerTout = () => changer({ tirages: Array.from({ length: 6 }, () => lancer4d6(lancer).total).sort((x, y) => y - x), base: {} })
  return (
    <>
      {b.methode === 'standard' && <p className="doux">Place les valeurs 15, 14, 13, 12, 10 et 8, une par caractéristique.</p>}
      {b.methode === 'des' && (
        <Carte titre="Lancer 4d6 pour chaque caractéristique">
          <Interrupteur titre="J’ai lancé mes vrais dés" consequence="Pour chaque total, lance 4d6, garde les 3 meilleurs dés et additionne-les (de 3 à 18). Pas de relance." actif={b.vraisDes} onChange={(v) => changer({ vraisDes: v, tirages: [], base: {} })} />
          {!b.vraisDes && (b.tirages.length === 6
            ? <p>Tes 6 totaux : <b>{b.tirages.join(', ')}</b>. Pas de relance : place-les ci-dessous.</p>
            : <Bouton variante="plein" large icone="d20" onClick={lancerTout}>Lancer les dés (6 × 4d6)</Bouton>)}
          {b.vraisDes && <SaisieTotaux onChange={(t) => changer({ tirages: t, base: {} })} />}
        </Carte>
      )}
      <Carte>
        <div className="ligne-carac entete-carac"><span /><span aria-hidden="true">Valeur</span><span aria-hidden="true">Finale</span><span aria-hidden="true">Mod.</span></div>
        {CARACS.map((c) => {
          const final = valeurFinale(b, c)
          const bonus = b.bonus[c]
          return (
            <div key={c} className="ligne-carac">
              <span className="nom-carac">
                <b>{NOM_CARAC[c]}</b>{bonus ? <span className="bonus-historique">+{bonus} historique</span> : null}
              </span>
              <span className="valeur-carac">
              {b.methode === 'points'
                ? <Compteur libelle={NOM_CARAC[c]} valeur={b.base[c] ?? 8} min={8} max={15} onChange={(v) => changer({ base: { ...b.base, [c]: v } })} />
                : (
                    <select className="choix-valeur" aria-label={NOM_CARAC[c]} value={b.base[c] ?? ''} disabled={!valeurs.length}
                      onChange={(e) => changer({ base: { ...b.base, [c]: Number(e.target.value) } })}>
                      <option value="" disabled>–</option>
                      {libres(c).map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  )}
              </span>
              <span className={`chiffre-m finale${bonus ? ' or-texte' : ''}`}>{b.base[c] !== undefined ? final : ''}</span>
              <span className={`chiffre-m mod${bonus ? ' or-texte' : ''}`}>{b.base[c] !== undefined ? signe(modificateur(final)) : ''}</span>
              <small className="description-carac">{DESCRIPTION_CARAC[c]}</small>
            </div>
          )
        })}
      </Carte>
      {b.methode === 'points' && <p className="doux">Coûts : {Object.entries(COUT_POINTS).map(([v, n]) => `${v} = ${n}`).join(' · ')}</p>}
    </>
  )
}

// ---------- 10k / 10l Choix ----------
function EtapeChoix({ b, changer, outilsConnus, nomObjet, section }: Etape & { outilsConnus: string[]; nomObjet: (id: string) => string; section?: OngletChoix }) {
  const blocs = blocsDeChoix(b, outilsConnus).filter((x) => !section || sectionDuBloc(x) === section)
  return (
    <>
      {blocs.map((bloc) => <Bloc key={`${bloc.type}-${'source' in bloc ? bloc.source : 'id' in bloc ? bloc.id : ''}`} b={b} bloc={bloc} changer={changer} nomObjet={nomObjet} outilsConnus={outilsConnus} />)}
    </>
  )
}

// Une phrase par type de choix : à quoi il sert.
const AIDE_BLOC: Partial<Record<BlocDeChoix['type'], string>> = {
  competences: 'Tu ajoutes ton bonus de maîtrise aux tests de ces compétences.',
  outil: 'Tu ajoutes ton bonus de maîtrise quand tu utilises cet outil.',
  don: 'Un talent en plus, qui donne un avantage précis.',
  bottes: 'Avec ces armes, tu déclenches un effet spécial quand tu attaques.',
  mineurs: 'Des sorts que tu lances à volonté, sans dépenser d’emplacement.',
  prepares: 'Des sorts de niveau 1 que tu lances avec tes emplacements. Tu pourras en changer après un repos long.',
  langues: 'Tu les parles, les lis et les écris.',
  expertise: 'Ta maîtrise compte double sur ces compétences. Choisis parmi celles que tu maîtrises déjà.',
  grimoire: 'Les sorts de ton grimoire. Tu prépares ensuite tes sorts parmi eux, et tu en ajouteras à chaque niveau.',
  multiples: 'Celles qui demandent un niveau plus haut ou une autre manifestation sont grisées.',
}

function Bloc({ b, bloc, changer, nomObjet, outilsConnus }: Etape & { bloc: BlocDeChoix; nomObjet: (id: string) => string; outilsConnus: string[] }) {
  const n = manque(b, bloc)
  const [vu, setVu] = useState<Vu | null>(null)
  const voir = (v: Vu, action: () => void) => () => { setVu(v); action() }
  const aide = AIDE_BLOC[bloc.type]
  const pied = vu && <Apercu vu={vu} onFermer={() => setVu(null)} />
  switch (bloc.type) {
    case 'option':
      return (
        <BlocChoix titre={bloc.titre} choisis={1 - n} max={1} pied={pied}>
          {bloc.options.map((o) => <PuceChoix key={o.id} libelle={o.nom} etat={b.options[bloc.id] === o.id ? 'cochee' : 'libre'} onClick={voir({ type: 'option', cle: `${b.classe}:${bloc.id}`, nom: o.nom }, () => changer({ options: { ...b.options, [bloc.id]: o.id } }))} />)}
        </BlocChoix>
      )
    case 'competences': {
      const acquises = competencesAcquises(b, bloc.source)
      const comps = b.competences[bloc.source] ?? [], outs = b.outils[bloc.source] ?? []
      const pris = comps.length + outs.length
      return (
        <BlocChoix titre={bloc.titre} choisis={pris} max={bloc.nombre} aide={aide} pied={pied}>
          {bloc.parmi.filter((x) => !outilsConnus.includes(x)).sort(parNom(nomComp)).map((x) => (
            <PuceChoix key={x} libelle={nomComp(x)} etat={acquises.has(x) ? 'acquise' : comps.includes(x) ? 'cochee' : 'libre'} raison={acquises.get(x)}
              onClick={voir({ type: 'competence', id: x, nom: nomComp(x) }, () => changer({ competences: { ...b.competences, [bloc.source]: comps.includes(x) ? comps.filter((y) => y !== x) : pris < bloc.nombre ? [...comps, x] : comps } }))} />
          ))}
          {bloc.outils && bloc.parmi.filter((x) => outilsConnus.includes(x)).sort(parNom(nomObjet)).map((x) => (
            <PuceChoix key={x} libelle={nomObjet(x)} etat={outs.includes(x) ? 'cochee' : 'libre'}
              onClick={voir({ type: 'outil', id: x, nom: nomObjet(x) }, () => changer({ outils: { ...b.outils, [bloc.source]: outs.includes(x) ? outs.filter((y) => y !== x) : pris < bloc.nombre ? [...outs, x] : outs } }))} />
          ))}
        </BlocChoix>
      )
    }
    case 'expertise': {
      // Seules les compétences déjà maîtrisées (classe, historique, espèce) ; maîtrise doublée.
      const acquises = competencesAcquises(b)
      const pris = expertisesValides(b)
      return (
        <BlocChoix titre={bloc.titre} choisis={pris.length} max={bloc.nombre} aide={aide} pied={pied}>
          {acquises.size === 0 && <p className="doux">Choisis d’abord tes compétences.</p>}
          {[...acquises.keys()].sort(parNom(nomComp)).map((x) => (
            <PuceChoix key={x} libelle={nomComp(x)} etat={pris.includes(x) ? 'cochee' : 'libre'}
              onClick={voir({ type: 'competence', id: x, nom: nomComp(x) }, () => changer({ expertises: pris.includes(x) ? pris.filter((y) => y !== x) : pris.length < bloc.nombre ? [...pris, x] : pris }))} />
          ))}
        </BlocChoix>
      )
    }
    case 'outil':
      return (
        <BlocChoix titre={bloc.titre} choisis={1 - n} max={1} aide={aide} pied={pied}>
          {bloc.parmi.map((x) => <PuceChoix key={x} libelle={nomObjet(x)} etat={b.outils[bloc.source]?.includes(x) ? 'cochee' : 'libre'} onClick={voir({ type: 'outil', id: x, nom: nomObjet(x) }, () => changer({ outils: { ...b.outils, [bloc.source]: [x] } }))} />)}
        </BlocChoix>
      )
    case 'don': {
      const valeur = bloc.source === 'espece' ? b.donEspece : b.donStyle
      return (
        <BlocChoix titre={bloc.titre} choisis={1 - n} max={1} aide={aide} pied={pied}>
          {bloc.parmi.map((x) => <PuceChoix key={x} libelle={dons[x]?.nom ?? x} etat={valeur === x ? 'cochee' : 'libre'}
            onClick={voir({ type: 'don', id: x, nom: dons[x]?.nom ?? x }, () => changer(bloc.source === 'espece' ? { donEspece: x, initie: Object.fromEntries(Object.entries(b.initie).filter(([k]) => k !== 'espece')), outils: Object.fromEntries(Object.entries(b.outils).filter(([k]) => k !== 'doue-espece')) } : { donStyle: x }))} />)}
        </BlocChoix>
      )
    }
    case 'bottes':
      return (
        <BlocChoix titre={bloc.titre} choisis={b.bottes.length} max={bloc.nombre} aide={aide}>
          {bloc.parmi.sort(parNom(nomObjet)).map((x) => <PuceChoix key={x} libelle={`${nomObjet(x)} · ${arme(x)?.botte ?? ''}`} etat={b.bottes.includes(x) ? 'cochee' : 'libre'}
            onClick={() => changer({ bottes: basculer(b.bottes, x, bloc.nombre) })} />)}
        </BlocChoix>
      )
    case 'multiples': {
      const pris = b.multiples?.[bloc.id] ?? []
      return (
        <BlocChoix titre={bloc.titre} choisis={pris.length} max={bloc.nombre} aide={aide} pied={pied}>
          {bloc.options.map((o) => <PuceChoix key={o.id} libelle={o.nom} etat={o.grise ? 'acquise' : pris.includes(o.id) ? 'cochee' : 'libre'} raison={o.grise}
            onClick={voir({ type: 'option', cle: `${b.classe}:${o.id}`, nom: o.nom, entier: true }, () => changer({ multiples: { ...(b.multiples ?? {}), [bloc.id]: basculer(pris, o.id, bloc.nombre) } }))} />)}
        </BlocChoix>
      )
    }
    case 'grimoire': {
      const g = b.grimoire ?? []
      return (
        <BlocChoix titre={bloc.titre} choisis={g.length} max={bloc.nombre} aide={aide} pied={pied}>
          {bloc.parmi.sort(parNom(nomSort)).map((x) => <PuceChoix key={x} libelle={nomSort(x)} etat={g.includes(x) ? 'cochee' : 'libre'}
            onClick={voir({ type: 'sort', id: x, nom: nomSort(x) }, () => { const ng = basculer(g, x, bloc.nombre); changer({ grimoire: ng, prepares: b.prepares.filter((y) => ng.includes(y)) }) })} />)}
        </BlocChoix>
      )
    }
    case 'mineurs':
    case 'prepares': {
      const cle = bloc.type
      if (cle === 'prepares' && bloc.parmi.length === 0) return (
        <BlocChoix titre={bloc.titre} choisis={0} max={bloc.nombre} aide="Choisis d’abord les sorts de ton grimoire : tu prépares parmi eux."><span /></BlocChoix>
      )
      // Sorts déjà donnés par Initié à la magie : grisés (ils sont toujours préparés, inutile de les choisir deux fois).
      const parDon = new Set(Object.values(b.initie).flatMap((i) => [...i.mineurs, ...(i.sort ? [i.sort] : [])]))
      return (
        <BlocChoix titre={bloc.titre} choisis={b[cle].length} max={bloc.nombre} aide={aide} pied={pied}>
          {bloc.parmi.sort(parNom(nomSort)).map((x) => <PuceChoix key={x} libelle={nomSort(x)} etat={b[cle].includes(x) ? 'cochee' : parDon.has(x) ? 'acquise' : 'libre'} raison="Initié à la magie"
            onClick={voir({ type: 'sort', id: x, nom: nomSort(x) }, () => changer({ [cle]: basculer(b[cle], x, bloc.nombre) }))} />)}
        </BlocChoix>
      )
    }
    case 'initie': {
      const i = b.initie[bloc.source] ?? { liste: bloc.liste ?? '', mineurs: [], sort: null }
      const maj = (m: Partial<typeof i>) => changer({ initie: { ...b.initie, [bloc.source]: { ...i, ...m } } })
      const deja = [...b.mineurs, ...Object.entries(b.initie).filter(([k]) => k !== bloc.source).flatMap(([, x]) => x.mineurs)]
      return (
        <Carte titre={bloc.titre}>
          {!bloc.liste && (
            <BlocChoix titre="Liste de sorts" choisis={i.liste ? 1 : 0} max={1}>
              {LISTES_INITIE.map((l) => <PuceChoix key={l} libelle={classes[l]?.nom ?? l[0].toUpperCase() + l.slice(1)} etat={i.liste === l ? 'cochee' : 'libre'} onClick={() => maj({ liste: l, mineurs: [], sort: null })} />)}
            </BlocChoix>
          )}
          {i.liste && (
            <>
              <BlocChoix titre="2 sorts mineurs" choisis={i.mineurs.length} max={2} pied={vu && vu.type === 'sort' && sort(vu.id)?.niveau === 0 ? pied : null}>
                {sortsDeListe(i.liste, 0).sort(parNom(nomSort)).map((x) => <PuceChoix key={x} libelle={nomSort(x)} etat={deja.includes(x) ? 'acquise' : i.mineurs.includes(x) ? 'cochee' : 'libre'} raison="déjà choisi"
                  onClick={voir({ type: 'sort', id: x, nom: nomSort(x) }, () => maj({ mineurs: basculer(i.mineurs, x, 2) }))} />)}
              </BlocChoix>
              <BlocChoix titre="1 sort de niveau 1, gratuit une fois par repos long" choisis={i.sort ? 1 : 0} max={1} pied={vu && vu.type === 'sort' && sort(vu.id)?.niveau !== 0 ? pied : null}>
                {sortsDeListe(i.liste, 1).sort(parNom(nomSort)).map((x) => <PuceChoix key={x} libelle={nomSort(x)} etat={i.sort === x ? 'cochee' : b.prepares.includes(x) ? 'acquise' : 'libre'} raison="déjà préparé"
                  onClick={voir({ type: 'sort', id: x, nom: nomSort(x) }, () => maj({ sort: i.sort === x ? null : x }))} />)}
              </BlocChoix>
            </>
          )}
        </Carte>
      )
    }
    case 'langues':
      return (
        <BlocChoix titre="Langues : le commun, plus 2 au choix" choisis={b.langues.length} max={2} aide={aide}>
          {bloc.parmi.map((x) => <PuceChoix key={x} libelle={nomLangue(x)} etat={b.langues.includes(x) ? 'cochee' : 'libre'} onClick={() => changer({ langues: basculer(b.langues, x, 2) })} />)}
        </BlocChoix>
      )
    case 'equipement': {
      const cle = bloc.source === 'classe' ? 'equipementClasse' : 'equipementHistorique'
      return (
        <Carte titre={bloc.titre}>
          {bloc.options.map((o) => <CarteOption key={o.id} nom={`Option ${o.id}`} choisie={b[cle] === o.id} onClick={() => changer({ [cle]: o.id })}
            resume={o.lignes.map((l) => texteLigne(l, nomObjet)).join(', ')} />)}
        </Carte>
      )
    }
  }
}

function texteLigne(l: LigneEquipement, nomObjet: (id: string) => string): string {
  if ('pieces' in l) return `${l.pieces} ${l.piece}`
  if ('nom' in l) return `${l.quantite > 1 ? `${l.quantite} ` : ''}${l.nom}`
  if (l.ref === OUTIL_DE_CLASSE) return 'L’outil ou l’instrument choisi ci-dessus'
  return `${l.quantite > 1 ? `${l.quantite} ` : ''}${l.variante ? l.variante.replace(/-/g, ' ') : nomObjet(l.ref)}${l.precision && !/ci-dessus/.test(l.precision) ? ` ${l.precision}` : ''}`
}

// ---------- 10m Détails ----------
function EtapeDetails({ b, changer }: Etape) {
  return (
    <>
      <Champ libelle="Nom" valeur={b.nom} onChange={(v) => changer({ nom: v })} exemple="Demir" />
      <ListeDeroulante libelle="Alignement" valeur={b.alignement} onChange={(v) => changer({ alignement: v })} options={ALIGNEMENTS.map((a) => ({ id: a, libelle: a }))} aide="Facultatif" />
      <AideAlignement choisi={b.alignement} />
      <Champ libelle="Apparence" long valeur={b.apparence} onChange={(v) => changer({ apparence: v })} exemple="Cheveux, yeux, signes particuliers…" aide="Facultatif" />
      <Carte titre="Niveau de départ" droite={<Compteur libelle="Niveau de départ" valeur={b.niveauDepart ?? 1} min={1} max={20} onChange={(v) => changer({ niveauDepart: v })} />}>
        <p className="doux">{(b.niveauDepart ?? 1) > 1
          ? `Ton personnage est créé au niveau 1, puis je te guide pour chaque niveau jusqu’au ${b.niveauDepart} (PV, améliorations, sorts). Son XP part de ${seuilXp(b.niveauDepart ?? 1).toLocaleString('fr-BE')}.`
          : 'Si ton MJ fait commencer la campagne plus haut, augmente ce niveau.'}</p>
      </Carte>
      <p className="doux">Le portrait et la campagne viendront avec le journal de campagne.</p>
    </>
  )
}

// ---------- 10n Récapitulatif ----------
function Recapitulatif({ b, catalogue }: { b: Brouillon; catalogue: Objet[] }) {
  const p0 = creerPersonnage(b, catalogue, 'apercu', '')
  const p = { ...p0, favoris: { ...p0.favoris, epingles: epinglesParDefaut(p0), initialises: true } }
  const v = valeurs(p), js = sauvegardes(p), inc = incantation(p)
  const ligne = (titre: string, contenu: ReactNode) => <div className="recap-ligne"><span className="etiquette">{titre}</span><span>{contenu}</span></div>
  return (
    <>
      <Carte titre={b.nom || 'Ton personnage'} droite={`${classes[b.classe!]?.nom} 1`}>
        <div className="grille-3 recap-tuiles">
          <div><span className="etiquette">PV</span><span className="chiffre-l">{pvMax(p)}</span></div>
          <div><span className="etiquette">CA</span><span className="chiffre-l">{classeArmure(p).total}</span></div>
          <div><span className="etiquette">Initiative</span><span className="chiffre-l">{signe(initiative(p).total)}</span></div>
        </div>
        {ligne('Origine', `${historiques[b.historique!]?.nom} · ${especes[b.espece!]?.nom} · ${formatMetres(vitesse(p).metres)}`)}
        {ligne('Caractéristiques', CARACS.map((c) => `${c.toUpperCase()} ${v[c]} (${signe(modificateur(v[c]))})`).join(' · '))}
        {ligne('Sauvegardes', CARACS.filter((c) => js[c].maitrise).map((c) => `${NOM_CARAC[c]} ${signe(js[c].bonus)}`).join(', '))}
        {ligne('Compétences', competencesCalculees(p).filter((c) => c.maitrise).map((c) => `${nomComp(c.id)} ${signe(c.bonus)}`).join(', '))}
        {inc.lanceur && ligne('Sorts', `DD ${inc.dd} · attaque ${signe(inc.attaque)} · ${p.sorts.map((s) => nomSort(s.ref)).join(', ')}`)}
        {ligne('Langues', p.origine.langues.map(nomLangue).join(', '))}
      </Carte>
      <Carte titre="Sur l’écran Combat">
        {attaques(p).favoris.map((l) => <div key={l.id} className="recap-ligne"><span><b>{l.nom}</b> <small>{l.sous}</small></span><span className="chiffre-m">{l.annonce}</span></div>)}
      </Carte>
      <Carte titre="Dans le sac">
        <p className="doux">{p.objets.map((o) => `${o.quantite > 1 ? `${o.quantite} ` : ''}${o.nom}`).join(', ')} · {p.bourse.po} po</p>
      </Carte>
    </>
  )
}

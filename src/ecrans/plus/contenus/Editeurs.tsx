// Lot 6b : les 5 éditeurs de Mes contenus (historique, espèce, sous-classe, sort, don) et les 6 types d'effets (RM29).
// Le texte de règle n'est jamais fourni par l'app : le joueur le recopie de son livre (RM30).
import { useEffect, useState } from 'react'
import { Bouton, Carte, Compteur, Feuille, Segmente } from '../../../composants/ui'
import { Champ, Interrupteur, LienAjout, ListeDeroulante, PuceChoix } from '../../../composants/formulaires'
import { depot } from '../../../etat/magasin'
import type { ContenuLibre, TypeContenu } from '../../../donnees/depot'
import { chargerEquipement, chargerTextes, classes, competences, dons, sorts, texteCharge, texteSort, type Textes } from '../../../referentiel'
import type { Carac, Effet } from '../../../referentiel/schemas'
import { NOM_CARAC } from '../../../regles/caracteristiques'
import { fusionner, oublier } from '../../../referentiel/fusion'

const CARACS: { id: Carac; nom: string }[] = [
  { id: 'for', nom: 'Force' }, { id: 'dex', nom: 'Dextérité' }, { id: 'con', nom: 'Constitution' },
  { id: 'int', nom: 'Intelligence' }, { id: 'sag', nom: 'Sagesse' }, { id: 'cha', nom: 'Charisme' },
]
const ECOLES = ['Abjuration', 'Divination', 'Enchantement', 'Évocation', 'Illusion', 'Invocation', 'Nécromancie', 'Transmutation']
const CLASSES_SORTS = ['Barde', 'Clerc', 'Druide', 'Ensorceleur', 'Magicien', 'Occultiste', 'Paladin', 'Rôdeur']
const DEGATS = ['acide', 'contondants', 'feu', 'force', 'foudre', 'froid', 'nécrotiques', 'perforants', 'poison', 'psychiques', 'radiants', 'tonnerre', 'tranchants']
const CIBLES = [
  { id: 'vitesse', libelle: 'Vitesse (m)' }, { id: 'pv-max-par-niveau', libelle: 'PV max par niveau' }, { id: 'pv-max', libelle: 'PV max' },
  { id: 'ca-en-armure', libelle: 'CA quand tu portes une armure' }, { id: 'attaque-distance', libelle: 'Attaque avec une arme à distance' },
  { id: 'vision-dans-le-noir', libelle: 'Vision dans le noir (m)' },
]
const TYPES_EFFET: { id: Effet['type']; libelle: string }[] = [
  { id: 'caracteristique', libelle: 'Caractéristique' }, { id: 'bonus', libelle: 'Bonus chiffré' }, { id: 'maitrise', libelle: 'Maîtrise' },
  { id: 'sort', libelle: 'Sort appris' }, { id: 'resistance', libelle: 'Résistance' }, { id: 'utilisations', libelle: 'Utilisations limitées' },
]
const DOMAINES = [
  { id: 'competence', libelle: 'Compétences' }, { id: 'sauvegarde', libelle: 'Jets de sauvegarde' },
  { id: 'armes', libelle: 'Armes' }, { id: 'armures', libelle: 'Armures' }, { id: 'outil', libelle: 'Outils' },
] as const
const VALEURS_DOMAINE: Record<string, { id: string; libelle: string }[]> = {
  competence: competences.map((c) => ({ id: c.id, libelle: c.nom })),
  sauvegarde: CARACS.map((c) => ({ id: c.id, libelle: c.nom })),
  armes: [{ id: 'courantes', libelle: 'Armes courantes' }, { id: 'guerre', libelle: 'Armes de guerre' }],
  armures: [{ id: 'legere', libelle: 'Légères' }, { id: 'intermediaire', libelle: 'Intermédiaires' }, { id: 'lourde', libelle: 'Lourdes' }, { id: 'bouclier', libelle: 'Boucliers' }],
}
const RECOPIE = 'Recopie le texte de ton livre (il reste sur ce téléphone).'

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'
const nouvelId = (nom: string) => `mc_${slug(nom)}-${crypto.randomUUID().slice(0, 4)}`
const basculer = <T,>(l: T[], x: T, max = 99) => (l.includes(x) ? l.filter((y) => y !== x) : l.length < max ? [...l, x] : l)
const tousSorts = () => [...sorts].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((s) => ({ id: s.id, libelle: `${s.nom} (${s.niveau ? `niv. ${s.niveau}` : 'mineur'})` }))

// ---------- Les 6 types d'effets ----------
function effetVide(t: Effet['type']): Effet {
  switch (t) {
    case 'caracteristique': return { type: t, choix: [], valeur: 1, max: 20 }
    case 'bonus': return { type: t, cible: 'vitesse', valeur: 1.5 }
    case 'maitrise': return { type: t, domaine: 'competence', valeurs: [] }
    case 'sort': return { type: t, sort: '', toujoursPrepare: true }
    case 'resistance': return { type: t, degats: 'feu' }
    case 'utilisations': return { type: t, nombre: 1, recharge: 'repos-long' }
    default: return { type: 'special', code: '' }
  }
}
function EditeurEffet({ e, onChange, onRetirer }: { e: Effet; onChange: (e: Effet) => void; onRetirer: () => void }) {
  const [outils, setOutils] = useState<{ id: string; libelle: string }[]>([])
  useEffect(() => { if (e.type === 'maitrise' && e.domaine === 'outil') void chargerEquipement().then((l) => setOutils(l.filter((o) => o.type === 'outil').map((o) => ({ id: o.id, libelle: o.nom })))) }, [e])
  return (
    <div className="bloc-effet">
      <div className="champ-ligne"><b>{TYPES_EFFET.find((t) => t.id === e.type)?.libelle}</b><button className="ajout-lien lien-danger" onClick={onRetirer}>Retirer</button></div>
      {e.type === 'caracteristique' && (<>
        <p className="etiquette">+{e.valeur} au choix parmi</p>
        <div className="puces-choix">{CARACS.map((c) => <PuceChoix key={c.id} libelle={c.nom} etat={e.choix.includes(c.id) ? 'cochee' : 'libre'} onClick={() => onChange({ ...e, choix: basculer(e.choix, c.id) })} />)}</div>
        <Segmente libelle="Augmentation" valeur={String(e.valeur)} onChange={(v) => onChange({ ...e, valeur: Number(v) })} options={[{ id: '1', libelle: '+1' }, { id: '2', libelle: '+2' }]} />
      </>)}
      {e.type === 'bonus' && (<>
        <ListeDeroulante libelle="Ce qui augmente" valeur={e.cible} onChange={(cible) => onChange({ ...e, cible })} options={CIBLES} />
        <div className="champ-ligne"><span>Valeur</span><Compteur libelle="Valeur" valeur={e.valeur} min={-10} max={30} pas={e.cible === 'vitesse' || e.cible === 'vision-dans-le-noir' ? 1.5 : 1} onChange={(valeur) => onChange({ ...e, valeur })} /></div>
      </>)}
      {e.type === 'maitrise' && (<>
        <ListeDeroulante libelle="Domaine" valeur={e.domaine} onChange={(domaine) => onChange({ ...e, domaine, valeurs: [] })} options={[...DOMAINES]} />
        <div className="puces-choix">{(e.domaine === 'outil' ? outils : VALEURS_DOMAINE[e.domaine] ?? []).map((v) => (
          <PuceChoix key={v.id} libelle={v.libelle} etat={e.valeurs?.includes(v.id) ? 'cochee' : 'libre'} onClick={() => onChange({ ...e, valeurs: basculer(e.valeurs ?? [], v.id) })} />
        ))}</div>
      </>)}
      {e.type === 'sort' && (<>
        <ListeDeroulante libelle="Sort" valeur={e.sort} onChange={(sort) => onChange({ ...e, sort })} options={tousSorts()} />
        <Interrupteur titre="Toujours préparé" actif={!!e.toujoursPrepare} onChange={(v) => onChange({ ...e, toujoursPrepare: v })} />
        <Interrupteur titre="Une fois gratuitement par repos long" actif={!!e.gratuit} onChange={(v) => onChange({ ...e, gratuit: v ? 'repos-long' : undefined })} />
      </>)}
      {e.type === 'resistance' && <ListeDeroulante libelle="Dégâts" valeur={e.degats} onChange={(degats) => onChange({ ...e, degats })} options={DEGATS.map((d) => ({ id: d, libelle: d }))} />}
      {e.type === 'utilisations' && (<>
        <Interrupteur titre="Autant que ton bonus de maîtrise" actif={e.nombre === 'maitrise'} onChange={(v) => onChange({ ...e, nombre: v ? 'maitrise' : 1 })} />
        <Interrupteur titre="Autant qu’un modificateur (minimum 1)" actif={typeof e.nombre === 'object' && 'carac' in e.nombre} onChange={(v) => onChange({ ...e, nombre: v ? { carac: 'sag' } : 1 })} />
        {typeof e.nombre === 'object' && 'carac' in e.nombre && <ListeDeroulante libelle="Modificateur de" valeur={e.nombre.carac} onChange={(c) => onChange({ ...e, nombre: { carac: c as Carac } })} options={(['for', 'dex', 'con', 'int', 'sag', 'cha'] as Carac[]).map((c) => ({ id: c, libelle: NOM_CARAC[c] }))} />}
        {typeof e.nombre === 'number' && <div className="champ-ligne"><span>Nombre</span><Compteur libelle="Nombre d'utilisations" valeur={e.nombre} min={1} max={20} onChange={(nombre) => onChange({ ...e, nombre })} /></div>}
        <Segmente libelle="Recharge" valeur={e.recharge} onChange={(recharge) => onChange({ ...e, recharge })} options={[{ id: 'repos-court', libelle: 'Repos court' }, { id: 'repos-long', libelle: 'Repos long' }]} />
      </>)}
    </div>
  )
}
function Effets({ effets, onChange }: { effets: Effet[]; onChange: (e: Effet[]) => void }) {
  const [type, setType] = useState<Effet['type'] | ''>('')
  return (
    <div className="pile">
      <p className="doux">Ce que l’app calcule pour toi. Le reste (« quand un allié… ») reste dans le texte.</p>
      {effets.map((e, i) => <EditeurEffet key={i} e={e} onChange={(x) => onChange(effets.map((y, j) => (j === i ? x : y)))} onRetirer={() => onChange(effets.filter((_, j) => j !== i))} />)}
      <ListeDeroulante libelle="Ajouter un effet" valeur={type} options={TYPES_EFFET} onChange={(t) => { onChange([...effets, effetVide(t)]); setType('') }} />
    </div>
  )
}

// ---------- Traits (espèce) et aptitudes (sous-classe) ----------
type Partie = { id: string; nom: string; niveau?: number; effets?: Effet[] }
function Parties({ titre, parties, textes, avecNiveau, onChange }: {
  titre: string; parties: Partie[]; textes: Record<string, string>; avecNiveau?: boolean; onChange: (p: Partie[], t: Record<string, string>) => void
}) {
  return (
    <Carte titre={titre}>
      {parties.map((x, i) => {
        const maj = (y: Partie) => onChange(parties.map((z, j) => (j === i ? y : z)), textes)
        return (
          <div key={x.id} className="bloc-effet pile">
            <Champ libelle="Nom" valeur={x.nom} onChange={(nom) => maj({ ...x, nom })} />
            {avecNiveau && <div className="champ-ligne"><span>Niveau de classe</span><Compteur libelle="Niveau" valeur={x.niveau ?? 3} min={1} max={20} onChange={(niveau) => maj({ ...x, niveau })} /></div>}
            <Champ libelle="Texte" long aide={RECOPIE} valeur={textes[x.id] ?? ''} onChange={(t) => onChange(parties, { ...textes, [x.id]: t })} />
            <Effets effets={x.effets ?? []} onChange={(effets) => maj({ ...x, effets })} />
            <button className="ajout-lien lien-danger" onClick={() => onChange(parties.filter((_, j) => j !== i), textes)}>Retirer « {x.nom || 'sans nom'} »</button>
          </div>
        )
      })}
      <LienAjout libelle={avecNiveau ? 'Ajouter une aptitude' : 'Ajouter un trait'} onClick={() => onChange([...parties, { id: `p${crypto.randomUUID().slice(0, 6)}`, nom: '', ...(avecNiveau ? { niveau: 3 } : {}), effets: [] }], textes)} />
    </Carte>
  )
}

// ---------- Valeurs de départ ----------
type El = Record<string, unknown> & { id: string; nom: string }
function vide(type: TypeContenu): El {
  switch (type) {
    case 'historique': return { id: '', nom: '', caracteristiques: [], don: { id: '' }, competences: [], outil: { ref: '' }, equipement: { A: [], B: [{ pieces: 50, piece: 'po' }] } }
    case 'espece': return { id: '', nom: '', type: 'Humanoïde', tailles: ['M'], vitesse: 9, visionDansLeNoir: 0, traits: [] }
    case 'sousClasse': return { id: '', nom: '', classe: 'clerc', sortsToujoursPrepares: {}, aptitudes: [] }
    case 'sort': return { id: '', nom: '', niveau: 1, ecole: 'Évocation', classes: ['Clerc'], incantation: 'action', portee: '18 m', composantes: 'V, S', duree: 'instantanée', concentration: false, rituel: false, calcul: { type: 'aucun' } }
    case 'don': return { id: '', nom: '', categorie: 'general', prerequis: [], repetable: false, effets: [] }
  }
}
// Clé du texte principal dans les textes du référentiel.
const cleTexte = (type: TypeContenu, id: string) => (type === 'sort' ? id : type === 'sousClasse' ? `${id}:description` : `${type}:${id}`)
const parties = (type: TypeContenu, el: El): Partie[] => ((type === 'espece' ? el.traits : type === 'sousClasse' ? el.aptitudes : []) ?? []) as Partie[]

export default function Editeur({ type, contenu, onFermer, onFini }: { type: TypeContenu; contenu?: ContenuLibre; onFermer: () => void; onFini: (msg: string) => void }) {
  const existant = !!contenu?.id && !contenu.copieDe
  const [el, setEl] = useState<El>(() => (contenu ? structuredClone(contenu.element) as El : vide(type)))
  const [texte, setTexte] = useState('')
  const [textesParties, setTextesParties] = useState<Record<string, string>>({})
  const [outils, setOutils] = useState<{ id: string; libelle: string }[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const maj = (m: Partial<El>) => setEl((x) => ({ ...x, ...m }))

  // Les textes : ceux de Mes contenus, ou ceux de l'élément qu'on copie (pack, RM43).
  useEffect(() => {
    const t = contenu?.textes
    const source = contenu?.copieDe ?? contenu?.id ?? ''
    if (type === 'sort') {
      if (t?.sorts?.[source]) setTexte(t.sorts[source].texte)
      else if (contenu?.copieDe) void texteSort(contenu.copieDe).then((x) => x && setTexte(x.texte))
    } else if (source) {
      const famille = type === 'sousClasse' ? 'classes' : 'origines'
      const lire = (cle: string) => t?.[famille]?.[cle] ?? (contenu?.copieDe ? texteCharge(famille, cle) : undefined) ?? ''
      void chargerTextes(famille).then(() => {
        setTexte(lire(cleTexte(type, source)))
        setTextesParties(Object.fromEntries(parties(type, el).map((x) => [x.id, lire(`${source}:${x.id}`)])))
      })
    }
    if (type === 'historique') void chargerEquipement().then((l) => setOutils(l.filter((o) => o.type === 'outil').map((o) => ({ id: o.id, libelle: o.nom }))))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const enregistrer = async () => {
    if (!el.nom.trim()) return setErreur('Donne-lui un nom.')
    if (type === 'historique' && ((el.caracteristiques as string[]).length !== 3 || (el.competences as string[]).length !== 2 || !(el.don as { id: string }).id))
      return setErreur('Un historique a 3 caractéristiques, 2 compétences et un don d’origine.')
    if (type === 'sousClasse' && !(el.aptitudes as Partie[]).length) return setErreur('Ajoute au moins une aptitude.')
    if (type === 'espece' && !(el.traits as Partie[]).length) return setErreur('Ajoute au moins un trait.')
    const id = existant ? contenu!.id : nouvelId(el.nom)
    const element = { ...el, id, nom: el.nom.trim() }
    // Les parties gardent leurs identifiants ; leurs textes sont rangés sous « contenu:partie ».
    const famille = type === 'sousClasse' ? 'classes' : 'origines'
    const textes: Textes = type === 'sort'
      ? { sorts: texte.trim().length >= 20 ? { [id]: { texte: texte.trim() } } : {} }
      : { [famille]: Object.fromEntries([[cleTexte(type, id), texte], ...parties(type, element).map((x) => [`${id}:${x.id}`, textesParties[x.id] ?? ''])].filter(([, v]) => v)) }
    const c: ContenuLibre = { id, type, element: element as ContenuLibre['element'], textes }
    await depot.enregistrerContenu(c)
    fusionner({ [`${type}s`]: [element] } as never, textes, 'mes-contenus')
    onFini(existant ? `« ${element.nom} » modifié. Tous les personnages qui l’utilisent suivent.` : `« ${element.nom} » ajouté à Mes contenus.`)
  }
  const supprimer = async () => {
    const r = await depot.supprimerContenu(contenu!.id)
    if (!r.ok) { setConfirmer(false); return setErreur(`Utilisé par ${r.utilisateurs.join(', ')} : impossible de le supprimer.`) }
    oublier([contenu!.id])
    onFini(`« ${el.nom} » supprimé.`)
  }

  const nomType = { historique: 'historique', espece: 'espèce', sousClasse: 'sous-classe', sort: 'sort', don: 'don' }[type]
  const sortsSc = (el.sortsToujoursPrepares ?? {}) as Record<string, string[]>
  const calcul = (el.calcul ?? { type: 'aucun' }) as { type: 'attaque' | 'sauvegarde' | 'aucun'; carac?: Carac; degats?: { de: string; type: string; modificateur: boolean }; soins?: { de: string; modificateur: boolean }; parNiveau?: string }
  return (
    <Feuille titre={existant ? el.nom : `Créer ${type === 'espece' || type === 'sousClasse' ? 'une' : 'un'} ${nomType}`} onFermer={onFermer}
      pied={<div className="grille-1">
        <Bouton variante="plein" large onClick={() => void enregistrer()}>{existant ? 'Enregistrer' : 'Garder dans Mes contenus'}</Bouton>
        {existant && (confirmer
          ? <Bouton large onClick={() => void supprimer()}>Oui, supprimer « {el.nom} »</Bouton>
          : <Bouton large icone="moins" onClick={() => setConfirmer(true)}>Supprimer</Bouton>)}
      </div>}>
      <div className="pile">
        {existant && <p className="doux">Une modification s’applique à tous les personnages qui l’utilisent.</p>}
        <Champ libelle="Nom" valeur={el.nom} onChange={(nom) => maj({ nom })} erreur={erreur && !el.nom.trim() ? erreur : undefined} />

        {type === 'historique' && (<>
          <p className="etiquette">3 caractéristiques ({(el.caracteristiques as Carac[]).length}/3)</p>
          <div className="puces-choix">{CARACS.map((c) => <PuceChoix key={c.id} libelle={c.nom} etat={(el.caracteristiques as Carac[]).includes(c.id) ? 'cochee' : 'libre'} onClick={() => maj({ caracteristiques: basculer(el.caracteristiques as Carac[], c.id, 3) })} />)}</div>
          <ListeDeroulante libelle="Don d’origine" valeur={(el.don as { id: string }).id} onChange={(id) => maj({ don: { id } })}
            options={Object.values(dons).filter((d) => d.categorie === 'origine').sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((d) => ({ id: d.id, libelle: d.nom }))} />
          <p className="etiquette">2 compétences ({(el.competences as string[]).length}/2)</p>
          <div className="puces-choix">{competences.map((c) => <PuceChoix key={c.id} libelle={c.nom} etat={(el.competences as string[]).includes(c.id) ? 'cochee' : 'libre'} onClick={() => maj({ competences: basculer(el.competences as string[], c.id, 2) })} />)}</div>
          <ListeDeroulante libelle="Outil maîtrisé" valeur={(el.outil as { ref?: string }).ref ?? ''} onChange={(ref) => maj({ outil: { ref } })} options={outils} />
          <Champ libelle="Équipement (option A), une ligne par objet" long valeur={((el.equipement as { A: { nom?: string }[] }).A ?? []).map((l) => l.nom ?? '').join('\n')}
            aide="L’option B donne 50 po, comme dans le livre."
            onChange={(t) => maj({ equipement: { A: t.split('\n').map((s) => s.trim()).filter(Boolean).map((nom) => ({ nom, quantite: 1 })), B: [{ pieces: 50, piece: 'po' }] } })} />
        </>)}

        {type === 'espece' && (<>
          <Champ libelle="Type de créature" valeur={String(el.type)} onChange={(t) => maj({ type: t })} />
          <p className="etiquette">Taille</p>
          <div className="puces-choix">{[['P', 'Petite'], ['M', 'Moyenne']].map(([id, n]) => <PuceChoix key={id} libelle={n} etat={(el.tailles as string[]).includes(id) ? 'cochee' : 'libre'} onClick={() => { const t = basculer(el.tailles as string[], id); if (t.length) maj({ tailles: t }) }} />)}</div>
          <div className="champ-ligne"><span>Vitesse</span><Compteur libelle="Vitesse" valeur={el.vitesse as number} min={1.5} max={30} pas={1.5} format={(v) => `${String(v).replace('.', ',')} m`} onChange={(vitesse) => maj({ vitesse })} /></div>
          <div className="champ-ligne"><span>Vision dans le noir</span><Compteur libelle="Vision dans le noir" valeur={el.visionDansLeNoir as number} min={0} max={36} pas={18} format={(v) => (v ? `${v} m` : 'non')} onChange={(visionDansLeNoir) => maj({ visionDansLeNoir })} /></div>
          <Champ libelle="Description" long aide={RECOPIE} valeur={texte} onChange={setTexte} />
          <Parties titre="Traits" parties={el.traits as Partie[]} textes={textesParties} onChange={(traits, t) => { maj({ traits }); setTextesParties(t) }} />
        </>)}

        {type === 'sousClasse' && (<>
          <ListeDeroulante libelle="Classe" valeur={String(el.classe)} onChange={(classe) => maj({ classe })} options={Object.values(classes).map((c) => ({ id: c.id, libelle: c.nom }))} />
          <Champ libelle="Description" long aide={RECOPIE} valeur={texte} onChange={setTexte} />
          <Carte titre="Sorts toujours préparés">
            {Object.entries(sortsSc).sort(([a], [b]) => Number(a) - Number(b)).map(([niv, l]) => (
              <div key={niv} className="pile">
                <p className="etiquette">Niveau de classe {niv}</p>
                <div className="puces-choix">{l.map((s) => <PuceChoix key={s} libelle={`${sorts.find((x) => x.id === s)?.nom ?? s} ✕`} etat="cochee" onClick={() => maj({ sortsToujoursPrepares: { ...sortsSc, [niv]: l.filter((x) => x !== s) } })} />)}</div>
                <ListeDeroulante libelle={`Ajouter un sort au niveau ${niv}`} valeur="" options={tousSorts()} onChange={(s) => maj({ sortsToujoursPrepares: { ...sortsSc, [niv]: [...new Set([...l, s])] } })} />
              </div>
            ))}
            <ListeDeroulante libelle="Ajouter un niveau" valeur="" options={[1, 3, 5, 7, 9, 11, 13, 15, 17].filter((n) => !sortsSc[n]).map((n) => ({ id: String(n), libelle: `Niveau ${n}` }))}
              onChange={(n) => maj({ sortsToujoursPrepares: { ...sortsSc, [n]: [] } })} />
          </Carte>
          <Parties titre="Aptitudes" avecNiveau parties={el.aptitudes as Partie[]} textes={textesParties} onChange={(aptitudes, t) => { maj({ aptitudes }); setTextesParties(t) }} />
        </>)}

        {type === 'sort' && (<>
          <div className="champ-ligne"><span>Niveau</span><Compteur libelle="Niveau du sort" valeur={el.niveau as number} min={0} max={9} format={(v) => (v ? String(v) : 'mineur')} onChange={(niveau) => maj({ niveau })} /></div>
          <ListeDeroulante libelle="École" valeur={String(el.ecole)} onChange={(ecole) => maj({ ecole })} options={ECOLES.map((e) => ({ id: e, libelle: e }))} />
          <p className="etiquette">Classes</p>
          <div className="puces-choix">{CLASSES_SORTS.map((c) => <PuceChoix key={c} libelle={c} etat={(el.classes as string[]).includes(c) ? 'cochee' : 'libre'} onClick={() => { const l = basculer(el.classes as string[], c); if (l.length) maj({ classes: l }) }} />)}</div>
          <ListeDeroulante libelle="Temps d’incantation" valeur={String(el.incantation)} onChange={(incantation) => maj({ incantation })}
            options={['action', 'action Bonus', 'Réaction', '1 minute', '10 minutes', '1 heure', '8 heures'].map((x) => ({ id: x, libelle: x }))} />
          <Champ libelle="Portée" valeur={String(el.portee)} onChange={(portee) => maj({ portee })} exemple="18 m, contact, personnelle" />
          <Champ libelle="Composantes" valeur={String(el.composantes)} onChange={(composantes) => maj({ composantes })} exemple="V, S, M" />
          <Champ libelle="Durée" valeur={String(el.duree)} onChange={(duree) => maj({ duree })} exemple="instantanée, 1 minute" />
          <Interrupteur titre="Concentration" actif={!!el.concentration} onChange={(concentration) => maj({ concentration })} />
          <Interrupteur titre="Rituel" actif={!!el.rituel} onChange={(rituel) => maj({ rituel })} />
          <Carte titre="Ce que l’app calcule">
            <Segmente libelle="Jet" valeur={calcul.type} onChange={(t) => maj({ calcul: { ...calcul, type: t, carac: t === 'sauvegarde' ? calcul.carac ?? 'dex' : undefined } })}
              options={[{ id: 'attaque', libelle: 'Attaque' }, { id: 'sauvegarde', libelle: 'Sauvegarde' }, { id: 'aucun', libelle: 'Aucun' }]} />
            {calcul.type === 'sauvegarde' && <ListeDeroulante libelle="Sauvegarde de la cible" valeur={calcul.carac ?? 'dex'} onChange={(carac) => maj({ calcul: { ...calcul, carac } })} options={CARACS.map((c) => ({ id: c.id, libelle: c.nom }))} />}
            <Champ libelle="Dégâts" valeur={calcul.degats?.de ?? ''} exemple="2d8" onChange={(de) => maj({ calcul: { ...calcul, degats: de ? { de, type: calcul.degats?.type ?? 'radiants', modificateur: false } : undefined } })} />
            {calcul.degats && <ListeDeroulante libelle="Type de dégâts" valeur={calcul.degats.type} onChange={(t) => maj({ calcul: { ...calcul, degats: { ...calcul.degats!, type: t } } })} options={DEGATS.map((d) => ({ id: d, libelle: d }))} />}
            <Champ libelle="Soins" valeur={calcul.soins?.de ?? ''} exemple="2d8" onChange={(de) => maj({ calcul: { ...calcul, soins: de ? { de, modificateur: true } : undefined } })} />
            <Champ libelle="En plus par niveau d’emplacement au-dessus" valeur={calcul.parNiveau ?? ''} exemple="1d8" onChange={(parNiveau) => maj({ calcul: { ...calcul, parNiveau: parNiveau || undefined } })} />
          </Carte>
          <Champ libelle="Texte du sort" long aide={RECOPIE} valeur={texte} onChange={setTexte} />
        </>)}

        {type === 'don' && (<>
          <ListeDeroulante libelle="Catégorie" valeur={String(el.categorie)} onChange={(categorie) => maj({ categorie })}
            options={[{ id: 'origine', libelle: 'Origine' }, { id: 'general', libelle: 'Général' }, { id: 'style', libelle: 'Style de combat' }, { id: 'epique', libelle: 'Faveur épique' }]} />
          <Champ libelle="Prérequis" valeur={(el.prerequis as string[]).join(', ')} exemple="niveau 4, Sagesse 13 ou plus" onChange={(t) => maj({ prerequis: t.split(',').map((s) => s.trim()).filter(Boolean) })}
            aide="Séparés par des virgules. L’app vérifie « niveau N » et « Sagesse 13 ou plus » ; le reste est affiché pour information." />
          <Interrupteur titre="Répétable" actif={!!el.repetable} onChange={(repetable) => maj({ repetable })} />
          <Champ libelle="Texte du don" long aide={RECOPIE} valeur={texte} onChange={setTexte} />
          <Carte titre="Effets"><Effets effets={el.effets as Effet[]} onChange={(effets) => maj({ effets })} /></Carte>
        </>)}

        {type === 'historique' && <Champ libelle="Description" long aide={RECOPIE} valeur={texte} onChange={setTexte} />}
        {erreur && <p className="champ-message" role="alert">{erreur}</p>}
      </div>
    </Feuille>
  )
}

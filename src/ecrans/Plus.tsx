import { useEffect, useRef, useState } from 'react'
import { Bandeau, Bouton, Carte, Feuille, Ligne, Segmente } from '../composants/ui'
import { Installer } from '../composants/Installer'
import { depot, lancer, useMagasin, useModifier, usePerso } from '../etat/magasin'
import type { Personnage } from '../donnees/personnage'
import { nomFichier, type Sauvegarde } from '../donnees/depot'
import { pvMax } from '../regles/defense'
import { changementsReposLong, conduitDivin, depenserDeDeVie, desDeVie, reposCourt, reposLong } from '../regles/repos'
import { emplacements } from '../regles/sorts'
import { EnTete, SousEcran } from './EnTete'

export type SousPlus = 'menu' | 'repos' | 'persos' | 'reglages'

export function Plus({ ecran, aller }: { ecran: SousPlus; aller: (e: SousPlus) => void }) {
  if (ecran === 'repos') return <Repos retour={() => aller('menu')} />
  if (ecran === 'persos') return <Personnages retour={() => aller('menu')} />
  if (ecran === 'reglages') return <Reglages retour={() => aller('menu')} />
  return (
    <>
      <EnTete />
      <main className="contenu pile">
        <Carte>
          <Ligne icone="lune" titre="Repos" sous="Court ou long, avec ce que tu récupères" onClick={() => aller('repos')} />
          <Ligne icone="personnes" titre="Mes personnages" sous="Changer de fiche, exporter, importer" onClick={() => aller('persos')} />
          <Ligne icone="reglages" titre="Réglages" sous="Apparence, sauvegarde, à propos" onClick={() => aller('reglages')} />
        </Carte>
        <p className="doux centre">Capacités, notes, journal et lanceur libre arrivent après le POC.</p>
      </main>
    </>
  )
}

function Repos({ retour }: { retour: () => void }) {
  const p = usePerso()
  const modifier = useModifier()
  const [etape, setEtape] = useState<'choix' | 'court' | 'long'>('choix')
  const [jets, setJets] = useState<{ de: number; gain: number }[]>([])
  const [saisie, setSaisie] = useState('')
  const d = desDeVie(p)
  const cd = conduitDivin(p)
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
      <SousEcran titre="Repos court" onRetour={() => setEtape('choix')}>
        <div className="pile">
          <Carte titre="Dés de vie" droite={`${d.restants} sur ${d.total} · d${d.faces} ${d.modCon >= 0 ? '+' : '−'} ${Math.abs(d.modCon)}`}>
            <p className="pv-chiffres"><span className="chiffre-xl">{p.pv.actuels}</span><span className="chiffre-m doux">/ {max} PV</span></p>
            {jets.map((j, i) => <p key={i} className="doux">Dé {i + 1} : {j.de} {d.modCon >= 0 ? '+' : '−'} {Math.abs(d.modCon)} → +{j.gain} PV</p>)}
            {d.restants > 0 && p.pv.actuels < max ? (
              <div className="grille-1">
                <Bouton variante="plein" large icone="d20" onClick={() => depenser(lancer(d.faces))}>Lancer un d{d.faces}</Bouton>
                <div className="champ-ligne">
                  <input className="saisie saisie-courte" inputMode="numeric" placeholder={`1 à ${d.faces}`} value={saisie} aria-label="Résultat de ton vrai dé"
                    onChange={(e) => setSaisie(e.target.value.replace(/\D/g, ''))} />
                  <Bouton desactive={!(Number(saisie) >= 1 && Number(saisie) <= d.faces)} onClick={() => depenser(Number(saisie))}>J’ai lancé mon vrai dé</Bouton>
                </div>
              </div>
            ) : <p className="doux">{d.restants === 0 ? 'Plus de dé de vie : ils reviennent au repos long.' : 'Tes PV sont au maximum.'}</p>}
          </Carte>
          <Bouton variante="plein" large onClick={() => { modifier(reposCourt); retour() }}>Terminer le repos court{cd.restants < cd.total ? ' (conduit divin +1)' : ''}</Bouton>
        </div>
      </SousEcran>
    )

  if (etape === 'long') {
    const ch = changementsReposLong(p)
    return (
      <SousEcran titre="Repos long" onRetour={() => setEtape('choix')}>
        <div className="pile">
          <Carte titre="Ce qui change">
            {ch.length === 0 && <p className="doux">Rien à récupérer : tout est déjà au maximum.</p>}
            {ch.map((c) => (
              <div className="avant-apres" key={c.libelle}><span>{c.libelle}</span><span><span className="doux">{c.avant}</span> → <b>{c.apres}</b></span></div>
            ))}
          </Carte>
          <p className="doux">Tu pourras aussi changer tes sorts préparés (onglet Sorts).</p>
          <Bouton variante="plein" large onClick={() => { modifier(reposLong); retour() }}>Terminer le repos long</Bouton>
          <Bouton large onClick={() => setEtape('court')}>Repos interrompu : seulement les bénéfices d’un repos court</Bouton>
        </div>
      </SousEcran>
    )
  }

  return (
    <SousEcran titre="Repos" onRetour={retour}>
      <div className="pile">
        <p className="doux">Ce que {p.nom} récupère, d’après sa fiche actuelle :</p>
        <Carte titre="Repos court" droite="1 heure">
          <ul className="liste">
            <li>Dépenser des dés de vie pour regagner des PV ({d.restants} d{d.faces} disponibles)</li>
            {cd.total > 0 && <li>Conduit divin : +1 utilisation ({cd.restants} → {Math.min(cd.total, cd.restants + 1)})</li>}
          </ul>
          <Bouton variante="plein" large desactive={p.pv.actuels === 0} onClick={() => { setJets([]); setEtape('court') }}>Commencer</Bouton>
        </Carte>
        <Carte titre="Repos long" droite="8 heures">
          <ul className="liste">
            <li>Tous les PV ({p.pv.actuels} → {max}) et tous les dés de vie</li>
            {e1 && <li>Tous les emplacements de sort (niv. 1 : {e1.restants} → {e1.total})</li>}
            <li>Conduit divin au maximum, Sanctuaire gratuit à nouveau</li>
            <li>Inspiration héroïque (Ingénieux)</li>
            {p.epuisement > 0 && <li>Épuisement −1</li>}
          </ul>
          <Bouton variante="plein" large desactive={p.pv.actuels === 0} onClick={() => setEtape('long')}>Commencer</Bouton>
        </Carte>
        <p className="doux">Un repos est interrompu si tu joues l’initiative, lances un sort autre qu’un sort mineur ou subis des dégâts. Il faut au moins 1 PV pour commencer.</p>
      </div>
    </SousEcran>
  )
}

async function partager(s: Sauvegarde) {
  const nom = nomFichier(s)
  const fichier = new File([JSON.stringify(s, null, 2)], nom, { type: 'application/json' })
  if (navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: nom }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(fichier)
  a.download = nom
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

const ilYa = (iso: string) => {
  const j = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`
}

function useImport(apres: (msg: string) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const champ = (
    <input ref={ref} type="file" accept=".json,application/json" hidden onChange={async (e) => {
      const f = e.target.files?.[0]
      e.target.value = ''
      if (!f) return
      const r = await depot.importer(await f.text())
      apres(r.ok ? `${r.ajoutes.length} personnage${r.ajoutes.length > 1 ? 's' : ''} importé${r.ajoutes.length > 1 ? 's' : ''}.` : r.erreur)
    }} />
  )
  return { champ, ouvrir: () => ref.current?.click() }
}

function Personnages({ retour }: { retour: () => void }) {
  const ouvert = usePerso()
  const ouvrir = useMagasin((e) => e.ouvrir)
  const charger = useMagasin((e) => e.charger)
  const [liste, setListe] = useState<Personnage[]>([])
  const [rappel, setRappel] = useState<number | null>(null)
  const [menu, setMenu] = useState<Personnage | null>(null)
  const [supprimer, setSupprimer] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const rafraichir = async () => { setListe(await depot.liste()); setRappel(await depot.rappelExport()) }
  useEffect(() => { void rafraichir() }, [ouvert])
  const imp = useImport((m) => { setMessage(m); void rafraichir() })

  return (
    <SousEcran titre="Mes personnages" onRetour={retour}>
      <div className="pile">
        <p className="doux">{liste.length} personnage{liste.length > 1 ? 's' : ''} sur ce téléphone</p>
        {rappel !== null && (
          <Bandeau titre={rappel === Infinity ? 'Jamais exporté' : `Dernière sauvegarde il y a ${rappel} jours`}
            texte="Tes fiches ne vivent que sur ce téléphone : exporte-les pour ne rien perdre." action="Exporter mes personnages (.json)"
            onAction={async () => { await partager(await depot.exporter()); void rafraichir() }} />
        )}
        {message && <p className="ok" role="status">{message}</p>}
        {liste.map((q) => (
          <div key={q.id} className={`carte carte-perso${q.id === ouvert.id ? ' en-cours' : ''}`}>
            <button className="carte-perso-corps" onClick={async () => { await ouvrir(q.id); retour() }}>
              <span className="avatar">{q.nom[0]}</span>
              <span><b>{q.nom}</b>{q.id === ouvert.id && <span className="badge badge-or">En cours</span>}
                <small>Clerc {q.niveaux[0].niveau} · Humain</small><small>Modifié {ilYa(q.modifieLe)}</small></span>
            </button>
            <button className="rond" aria-label={`Actions pour ${q.nom}`} onClick={() => { setMenu(q); setSupprimer(false) }}>⋯</button>
          </div>
        ))}
        <Bouton large icone="importer" onClick={imp.ouvrir}>Importer un fichier .json</Bouton>
        {imp.champ}
        <p className="doux centre">La création de personnage arrive après le POC.</p>
      </div>
      {menu && (
        <Feuille titre={menu.nom} onFermer={() => setMenu(null)}>
          {!supprimer ? (
            <>
              <Ligne icone="exporter" titre={`Exporter ${menu.nom}`} sous="Un fichier .json à garder ou à partager" onClick={async () => { await partager(await depot.exporter(menu.id)); setMenu(null); void rafraichir() }} />
              <Ligne icone="ajout" titre="Dupliquer" sous="Pour tester une autre voie sans risque" onClick={async () => { await depot.dupliquer(menu.id); setMenu(null); void rafraichir() }} />
              <Ligne icone="fermer" titre={`Supprimer ${menu.nom}`} sous={liste.length < 2 ? 'Impossible : c’est ton seul personnage' : 'Une confirmation te sera demandée'}
                onClick={() => liste.length > 1 && setSupprimer(true)} />
            </>
          ) : (
            <>
              <p>Supprimer <b>{menu.nom}</b> de ce téléphone ? Sans export, la fiche est perdue pour de bon.</p>
              <div className="grille-2">
                <Bouton onClick={() => setSupprimer(false)}>Annuler</Bouton>
                <Bouton variante="danger" onClick={async () => {
                  await depot.supprimer(menu.id)
                  if (menu.id === ouvert.id) { await depot.changerParametres({ personnageOuvert: null }); await charger() }
                  setMenu(null); void rafraichir()
                }}>Supprimer</Bouton>
              </div>
            </>
          )}
        </Feuille>
      )}
    </SousEcran>
  )
}

function Reglages({ retour }: { retour: () => void }) {
  const prm = useMagasin((e) => e.parametres)
  const regler = useMagasin((e) => e.regler)
  const [persistant, setPersistant] = useState<boolean | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [nb, setNb] = useState(0)
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersistant); void depot.liste().then((l) => setNb(l.length)) }, [])
  const imp = useImport(setMessage)
  return (
    <SousEcran titre="Réglages et sauvegarde" onRetour={retour}>
      <div className="pile">
        <Carte titre="Apparence">
          <p className="etiquette">Thème</p>
          <Segmente libelle="Thème" valeur={prm.theme} onChange={(theme) => void regler({ theme })}
            options={[{ id: 'systeme', libelle: 'Automatique' }, { id: 'clair', libelle: 'Clair' }, { id: 'sombre', libelle: 'Sombre' }]} />
        </Carte>
        <Carte titre="Sauvegarde">
          <p className="doux">{prm.dernierExport ? `Dernier export ${ilYa(prm.dernierExport)}.` : 'Jamais exporté.'} Tes fiches ne vivent que sur ce téléphone. Si tu le perds ou vides le navigateur, seul un export permet de les retrouver.</p>
          <div className="grille-1">
            <Bouton variante="plein" large icone="exporter" onClick={async () => { await partager(await depot.exporter()); await regler({}) }}>{nb > 1 ? `Exporter mes ${nb} personnages` : 'Exporter mon personnage'} (.json)</Bouton>
            <Bouton large icone="importer" onClick={imp.ouvrir}>Importer un fichier .json</Bouton>
            {imp.champ}
            {message && <p className="ok" role="status">{message}</p>}
          </div>
          <p className="etiquette espace-haut">Me rappeler d’exporter</p>
          <Segmente libelle="Rappel" valeur={String(prm.rappelJours)} onChange={(v) => void regler({ rappelJours: Number(v) as 7 | 14 | 30 })}
            options={[{ id: '7', libelle: '7 jours' }, { id: '14', libelle: '14 jours' }, { id: '30', libelle: '30 jours' }]} />
          <p className="doux espace-haut"><b>Stockage protégé</b> : {persistant ? 'activé, le navigateur ne supprimera pas tes données pour faire de la place.' : 'pas encore accordé par le navigateur. Installer l’app aide à l’obtenir.'}</p>
          <Installer />
        </Carte>
        <Carte titre="À propos">
          <p className="texte-regle">Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l’adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse https://creativecommons.org/licenses/by/4.0/legalcode.</p>
          <p className="doux">Compatible avec la cinquième édition. Fiche D&amp;D · version {__VERSION__} (POC) · <a href="https://github.com/JeanPhiRo/fiche-dnd">code source sur GitHub</a></p>
        </Carte>
      </div>
    </SousEcran>
  )
}

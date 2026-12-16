// Mes personnages : ouvrir, dupliquer, exporter, importer, supprimer.
import { useEffect, useState } from 'react'
import { Bandeau, Bouton, Feuille, Ligne } from '../../../composants/ui'
import { depot, useMagasin, usePerso } from '../../../etat/magasin'
import type { Personnage } from '../../../donnees/personnage'
import { SousEcran } from '../../../composants/EnTete'
import { ilYa, partager, useImport } from '../sauvegarde'
import { libelleClasses, libelleEspece } from '../../../regles/identite'
import type { CopieNiveau } from '../../../donnees/depot'
import { joursRestants } from '../../../regles/progression'

export function Personnages({ retour, creer }: { retour: () => void; creer: () => void }) {
  const ouvert = usePerso()
  const ouvrir = useMagasin((e) => e.ouvrir)
  const charger = useMagasin((e) => e.charger)
  const [liste, setListe] = useState<Personnage[]>([])
  const [rappel, setRappel] = useState<number | null>(null)
  const [menu, setMenu] = useState<Personnage | null>(null)
  const [supprimer, setSupprimer] = useState(false)
  // Lot 4 (RM35) : la dernière montée du personnage, annulable pendant 30 jours.
  const [copie, setCopie] = useState<CopieNiveau | null>(null)
  const [annuler, setAnnuler] = useState(false)
  useEffect(() => { setCopie(null); setAnnuler(false); if (menu) void depot.derniereCopie(menu).then((c) => setCopie(c ?? null)) }, [menu])
  const [message, setMessage] = useState<string | null>(null)
  const [enErreur, setEnErreur] = useState(false)
  const rafraichir = async () => { setListe(await depot.liste()); setRappel(await depot.rappelExport()) }
  useEffect(() => { void rafraichir() }, [ouvert])
  const imp = useImport((m, e) => { setMessage(m); setEnErreur(!!e); void rafraichir() })

  return (
    <SousEcran titre="Mes personnages" onRetour={retour}>
      <div className="pile">
        <p className="doux">{liste.length} personnage{liste.length > 1 ? 's' : ''} sur ce téléphone</p>
        {rappel !== null && (
          <Bandeau titre={rappel === Infinity ? 'Jamais exporté' : `Dernière sauvegarde il y a ${rappel} jours`}
            texte="Tes fiches ne vivent que sur ce téléphone : exporte-les pour ne rien perdre." action="Exporter mes personnages (.json)"
            onAction={async () => { await partager(await depot.exporter()); void rafraichir() }} />
        )}
        {message && <p className={enErreur ? 'erreur' : 'ok'} role="status">{message}</p>}
        {liste.map((q) => (
          <div key={q.id} className={`carte carte-perso${q.id === ouvert.id ? ' en-cours' : ''}`}>
            <button className="carte-perso-corps" onClick={async () => { await ouvrir(q.id); retour() }}>
              <span className="avatar" aria-hidden="true">{q.nom[0]}</span>
              <span><b>{q.nom}</b>{q.id === ouvert.id && <>{' '}<span className="badge badge-or">En cours</span></>}{' '}
                <small>{libelleClasses(q)} · {libelleEspece(q)}</small>{' '}<small>Modifié {ilYa(q.modifieLe)}</small></span>
            </button>
            <button className="rond" aria-label={`Actions pour ${q.nom}`} onClick={() => { setMenu(q); setSupprimer(false) }}>⋯</button>
          </div>
        ))}
        <Bouton variante="plein" large icone="ajout" onClick={creer}>Créer un personnage</Bouton>
        <Bouton large icone="importer" onClick={imp.ouvrir}>Importer un fichier .json</Bouton>
        {imp.champ}
      </div>
      {menu && (
        <Feuille titre={menu.nom} onFermer={() => setMenu(null)}>
          {annuler && copie ? (
            <>
              <p>Revenir au niveau {copie.niveau - 1} ? La fiche reprend exactement l’état d’avant la montée : ce qui a changé depuis (PV, objets, sorts, XP) revient aussi en arrière.</p>
              <div className="grille-2">
                <Bouton onClick={() => setAnnuler(false)}>Garder le niveau {copie.niveau}</Bouton>
                <Bouton variante="danger" onClick={async () => {
                  await depot.annulerMontee(copie)
                  if (menu.id === ouvert.id) await ouvrir(menu.id)
                  setEnErreur(false); setMessage(`${menu.nom} est revenu au niveau ${copie.niveau - 1}.`)
                  setMenu(null); void rafraichir()
                }}>Revenir au niveau {copie.niveau - 1}</Bouton>
              </div>
            </>
          ) : !supprimer ? (
            <>
              {copie && <Ligne icone="retour" titre={`Annuler la montée au niveau ${copie.niveau} (${joursRestants(copie)} j)`} sous="Revenir à la fiche d’avant, un niveau à la fois" onClick={() => setAnnuler(true)} />}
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

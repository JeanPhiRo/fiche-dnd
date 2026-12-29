// Réglages : apparence, sauvegarde, installation, à propos.
import { useEffect, useState } from 'react'
import { Bouton, Carte, Segmente } from '../../../composants/ui'
import { Installer } from '../../../composants/Installer'
import { Interrupteur } from '../../../composants/formulaires'
import { jouerFanfare, jouerTrombone } from '../../../composants/son'
import { depot, useMagasin, useModifier, usePerso } from '../../../etat/magasin'
import { SousEcran } from '../../../composants/EnTete'
import { ilYa, partager, useImport } from '../sauvegarde'

export function Reglages({ versContenus }: { versContenus: () => void }) {
  const prm = useMagasin((e) => e.parametres)
  const regler = useMagasin((e) => e.regler)
  const [persistant, setPersistant] = useState<boolean | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [enErreur, setEnErreur] = useState(false)
  const [nb, setNb] = useState(0)
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersistant); void depot.liste().then((l) => setNb(l.length)) }, [])
  const imp = useImport((m, e) => { setMessage(m); setEnErreur(!!e) })
  const p = usePerso()
  const modifier = useModifier()
  return (
    <SousEcran titre="Réglages et sauvegarde">
      <div className="pile">
        <Carte titre="Apparence">
          <p className="etiquette">Thème</p>
          <Segmente libelle="Thème" valeur={prm.theme} onChange={(theme) => void regler({ theme })}
            options={[{ id: 'systeme', libelle: 'Automatique' }, { id: 'clair', libelle: 'Clair' }, { id: 'sombre', libelle: 'Sombre' }]} />
          <div className="grille-1 espace-haut">
            <Interrupteur titre="Son du 20 naturel" consequence="Une petite fanfare quand une attaque tombe sur 20" actif={prm.sonVingt !== false}
              onChange={(v) => { void regler({ sonVingt: v }); if (v) jouerFanfare() }} />
            <Interrupteur titre="Son du 1 naturel" consequence="Un trombone triste quand une attaque tombe sur 1" actif={prm.sonUn !== false}
              onChange={(v) => { void regler({ sonUn: v }); if (v) jouerTrombone() }} />
          </div>
        </Carte>
        <Carte titre="Règles de jeu">
          <p className="etiquette">Points de vie à la montée de niveau</p>
          <Segmente libelle="Points de vie à la montée" valeur={prm.pvMontee ?? 'moyenne'} onChange={(pvMontee) => void regler({ pvMontee })}
            options={[{ id: 'moyenne', libelle: 'Moyenne' }, { id: 'jet', libelle: 'Lancer' }, { id: 'vrai-de', libelle: 'Mon vrai dé' }]} />
          <p className="doux">Proposé par défaut dans l’assistant ; tu peux toujours changer au moment de monter.</p>
          <p className="etiquette espace-haut">Progression de {p.nom}</p>
          <Segmente libelle="Progression" valeur={p.progression} onChange={(progression) => modifier((q) => ({ ...q, progression }))}
            options={[{ id: 'xp', libelle: 'Points d’expérience' }, { id: 'jalons', libelle: 'Jalons' }]} />
          <p className="doux">Par jalons, le MJ annonce les niveaux : je ne compte plus l’XP.</p>
        </Carte>
        <Carte titre="Sauvegarde">
          <p className="doux">{prm.dernierExport ? `Dernier export ${ilYa(prm.dernierExport)}.` : 'Jamais exporté.'} Tes fiches ne vivent que sur ce téléphone. Si tu le perds ou vides le navigateur, seul un export permet de les retrouver.</p>
          <div className="grille-1">
            <Bouton variante="plein" large icone="exporter" onClick={async () => { await partager(await depot.exporter()); await regler({}) }}>{nb > 1 ? `Exporter mes ${nb} personnages` : 'Exporter mon personnage'} (.json)</Bouton>
            <Bouton large icone="importer" onClick={imp.ouvrir}>Importer un fichier .json</Bouton>
            {imp.champ}
            {message && <p className={enErreur ? 'erreur' : 'ok'} role="status">{message}</p>}
          </div>
          <p className="etiquette espace-haut">Me rappeler d’exporter</p>
          <Segmente libelle="Rappel" valeur={String(prm.rappelJours)} onChange={(v) => void regler({ rappelJours: Number(v) as 7 | 14 | 30 })}
            options={[{ id: '7', libelle: '7 jours' }, { id: '14', libelle: '14 jours' }, { id: '30', libelle: '30 jours' }]} />
          <p className="doux espace-haut"><b>Stockage protégé</b> : {persistant ? 'activé, le navigateur ne supprimera pas tes données pour faire de la place.' : 'pas encore accordé par le navigateur. Installer l’app aide à l’obtenir.'}</p>
          <Installer />
        </Carte>
        <Carte titre="Mes contenus">
          <p className="doux">Importe le pack de ton livre, ou crée tes historiques, espèces, sous-classes, sorts et dons.</p>
          <Bouton large icone="livre" onClick={versContenus}>Ouvrir Mes contenus</Bouton>
        </Carte>
        <Carte titre="À propos">
          <p className="texte-regle">Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l’adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse https://creativecommons.org/licenses/by/4.0/legalcode.</p>
          <p className="doux">Compatible avec la cinquième édition. Fiche D&amp;D · version {__VERSION__} · <a href="https://github.com/JeanPhiRo/fiche-dnd">code source sur GitHub</a></p>
        </Carte>
      </div>
    </SousEcran>
  )
}

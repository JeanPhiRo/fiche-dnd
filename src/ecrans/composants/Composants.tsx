// Page cachée « Composants » (adresse …/#composants) : les 30 composants du design system,
// en clair et en sombre, avec leur vrai code. Sert à vérifier le design system à chaque lot.
import { useState, type ReactNode } from 'react'
import { BarreOnglets, type Onglet } from '../../composants/BarreOnglets'
import { SousEcran } from '../../composants/EnTete'
import { AssistantEtapes, BarreAction, CarteAvantApres } from '../../composants/structure'
import { BlocChoix, CarteOption, Champ, Interrupteur, LienAjout, ListeDeroulante, PuceChoix, type EtatPuce } from '../../composants/formulaires'
import { BadgeModifie, EtoileInspiration, JaugePV, LegendeCouts, LigneAttaque, MarqueurMaitrise, PastillesSort, PuceEffet, PuceEtat, TuileCaracteristique } from '../../composants/jeu'
import { Bandeau, Bouton, Calcul, Carte, Compteur, Feuille, Pastilles, Segmente, Tuile } from '../../composants/ui'
import { De } from '../../composants/Lanceur'
import { usePerso } from '../../etat/magasin'
import { attaques } from '../../regles/combat'
import './composants-page.css'

function Bloc({ nom, role, children }: { nom: string; role: string; children: ReactNode }) {
  return (
    <section className="demo">
      <h2>{nom}</h2>
      <p className="doux">{role}</p>
      <div className="demo-zone">{children}</div>
    </section>
  )
}

function Catalogue() {
  const p = usePerso()
  const lignes = attaques(p).favoris
  const [pv, setPv] = useState(17)
  const [seg, setSeg] = useState<'a' | 'b'>('a')
  const [compte, setCompte] = useState(2)
  const [inter, setInter] = useState(true)
  const [puces, setPuces] = useState<Record<string, EtatPuce>>({ Histoire: 'cochee', Médecine: 'libre', Religion: 'acquise', Persuasion: 'libre' })
  const [option, setOption] = useState('moyenne')
  const [champ, setChamp] = useState('Marteau de Demir')
  const [poids, setPoids] = useState('')
  const [liste, setListe] = useState<'' | 'radiant' | 'feu' | 'autre'>('radiant')
  const [emp, setEmp] = useState(3)
  const [feuille, setFeuille] = useState(false)
  const [onglet, setOnglet] = useState<Onglet>('combat')
  const [etoile, setEtoile] = useState(true)
  const choisies = Object.values(puces).filter((x) => x === 'cochee').length

  return (
    <div className="pile">
      <Bloc nom="Carte" role="Regroupe un sujet, avec un titre or et une précision à droite.">
        <Carte titre="Ressources" droite="Repos long"><p>Contenu de la carte.</p></Carte>
      </Bloc>
      <Bloc nom="Bouton" role="Plein pour l'action principale, contour sinon ; danger et soin pour les PV.">
        <div className="demo-rangee">
          <Bouton variante="plein">Lancer</Bouton><Bouton>Annuler</Bouton><Bouton variante="danger" icone="moins">Dégâts</Bouton>
          <Bouton variante="soin" icone="ajout">Soins</Bouton><Bouton variante="discret">Lien</Bouton><Bouton desactive>Grisé</Bouton>
        </div>
      </Bloc>
      <Bloc nom="Tuile" role="Une valeur clé qu'on touche pour comprendre (CA, Initiative, Vitesse).">
        <div className="grille-3"><Tuile libelle="CA" valeur={18} /><Tuile libelle="Initiative" valeur="+2" /><Tuile libelle="Vitesse" valeur="1,50 m" alerte /></div>
      </Bloc>
      <Bloc nom="TuileCaracteristique" role="Le modificateur en grand, la valeur dessous ; bordure or pour la caractéristique d'incantation.">
        <div className="grille-3">
          <TuileCaracteristique carac="for" mod="+1" valeur={13} js={{ bonus: '+1', maitrise: false }} />
          <TuileCaracteristique carac="sag" mod="+3" valeur={17} js={{ bonus: '+5', maitrise: true }} principale />
          <TuileCaracteristique carac="int" mod="−1" valeur={8} />
        </div>
      </Bloc>
      <Bloc nom="BadgeModifie" role="Crayon or sur une valeur modifiée à la main.">
        <div className="grille-3"><BadgeModifie><Tuile libelle="CA" valeur={19} /></BadgeModifie></div>
      </Bloc>
      <Bloc nom="JaugePV" role="PV actuels sur le maximum ; rouge sous 25 %, temporaires en violet.">
        <JaugePV actuels={pv} max={24} temporaires={pv > 10 ? 5 : 0} onClick={() => setPv(pv > 5 ? pv - 6 : 24)} />
        <p className="doux">Touche la jauge pour faire baisser les PV.</p>
      </Bloc>
      <Bloc nom="PuceEtat" role="Un état (rouge) ou une concentration (violet), sous la jauge.">
        <div className="puces"><PuceEtat libelle="Empoisonné" onClick={() => {}} /><PuceEtat libelle="Épuisement 2" onClick={() => {}} /><PuceEtat concentration libelle="Concentration : Bénédiction" /></div>
      </Bloc>
      <Bloc nom="LigneAttaque" role="Une arme ou un sort épinglé : le fond de l'icône dit le coût, à droite le chiffre annoncé.">
        <Carte>{lignes.slice(0, 3).map((l) => <LigneAttaque key={l.id} l={l} onClick={() => {}} />)}<LegendeCouts /></Carte>
      </Bloc>
      <Bloc nom="PastillesRessource" role="Une pastille par utilisation ; pleine = disponible.">
        <div className="ressource"><span><b>Conduit divin</b><small>Repos court ou long</small></span><Pastilles libelle="Conduit divin" total={2} restants={1} /></div>
        <div className="ressource"><span><b>Dés de vie (d8)</b><small>Au repos court</small></span><Pastilles libelle="Dés de vie" total={3} restants={3} couleur="soin" /></div>
      </Bloc>
      <Bloc nom="PastillesSort" role="Emplacements de sort en violet, toujours avec leur niveau.">
        <PastillesSort niveau={1} total={4} restants={emp} onChange={setEmp} />
      </Bloc>
      <Bloc nom="MarqueurMaitrise" role="Rond vide, point plein (maîtrisé), point cerclé (expertise).">
        <div className="demo-rangee"><span><MarqueurMaitrise niveau="aucune" /> Non maîtrisée</span><span><MarqueurMaitrise niveau="maitrise" /> Maîtrisée</span><span><MarqueurMaitrise niveau="expertise" /> Expertise</span></div>
      </Bloc>
      <Bloc nom="EtoileInspiration" role="Pleine = disponible, contour = aucune. Jamais un chiffre.">
        <button className="tuile" onClick={() => setEtoile(!etoile)}><span className="etiquette">Inspiration</span><EtoileInspiration disponible={etoile} /></button>
      </Bloc>
      <Bloc nom="De" role="Le dé qui roule puis se pose ; le dé écarté est barré.">
        <div className="demo-rangee"><De valeur={17} faces={20} roule={false} /><De valeur={4} faces={20} roule={false} className="ecarte" /></div>
      </Bloc>
      <Bloc nom="BlocCalcul" role="Le détail d'un calcul, ligne par ligne, total en or.">
        <Calcul lignes={[{ libelle: 'Base', valeur: '10' }, { libelle: 'Cotte de mailles', valeur: '+6' }, { libelle: 'Bouclier', valeur: '+2' }]} total={{ libelle: 'Classe d’armure', valeur: '18' }} />
      </Bloc>
      <Bloc nom="FeuilleInfo" role="La feuille du bas « je touche, je comprends ».">
        <Bouton onClick={() => setFeuille(true)}>Ouvrir une feuille</Bouton>
        {feuille && <Feuille titre="Classe d’armure" sousTitre="Cotte de mailles et bouclier" onFermer={() => setFeuille(false)}><p>Exemple de feuille.</p></Feuille>}
      </Bloc>
      <Bloc nom="BandeauRappel" role="Une règle non respectée ; reste tant que le problème existe.">
        <Bandeau titre="Tu portes trop lourd" texte="104 kg pour 97,5 kg : ta vitesse tombe à 1,50 m." action="Voir le sac" onAction={() => {}} />
      </Bloc>
      <Bloc nom="Segmente" role="Choisir une vue parmi 2 à 4.">
        <Segmente libelle="Exemple" valeur={seg} onChange={setSeg} options={[{ id: 'a', libelle: 'Mineurs' }, { id: 'b', libelle: 'Niv. 1' }]} />
      </Bloc>
      <Bloc nom="Compteur" role="Un nombre qu'on ajuste de 1 en 1.">
        <Compteur libelle="Quantité" valeur={compte} onChange={setCompte} min={0} max={20} />
      </Bloc>
      <Bloc nom="Champ" role="Saisie de texte ou de nombre, libellé au-dessus, unité à droite.">
        <Champ libelle="Nom de l’objet" valeur={champ} onChange={setChamp} />
        <Champ libelle="Poids" type="number" unite="kg" exemple="0,5" valeur={poids} onChange={setPoids} aide="Laisse vide si l’objet ne pèse presque rien." />
        <Champ libelle="Description" long exemple="Recopie le texte de ton livre" valeur="" onChange={() => {}} />
        <Champ libelle="Prix" valeur="abc" onChange={() => {}} erreur="Écris un nombre, par exemple 15." />
      </Bloc>
      <Bloc nom="ListeDeroulante" role="Choisir dans une liste connue, avec « Autre ».">
        <ListeDeroulante libelle="Type de dégâts" valeur={liste} onChange={setListe} aide="L’app l’affiche sur la ligne d’attaque."
          options={[{ id: 'radiant', libelle: 'Radiants' }, { id: 'feu', libelle: 'Feu' }, { id: 'autre', libelle: 'Autre' }]} />
      </Bloc>
      <Bloc nom="Interrupteur" role="Une option qui prend effet tout de suite ; peut ouvrir une zone.">
        <Interrupteur titre="Propriétés magiques" consequence="Bonus d’attaque, de dégâts ou de CA" actif={inter} onChange={setInter}>
          <p className="doux">La zone des propriétés apparaît ici.</p>
        </Interrupteur>
      </Bloc>
      <Bloc nom="PuceChoix" role="Cocher plusieurs éléments ; les acquis sont en pointillés avec leur origine.">
        <BlocChoix titre="Compétences de clerc" choisis={choisies} max={2}>
          {Object.entries(puces).map(([n, e]) => (
            <PuceChoix key={n} libelle={n} etat={e} raison="Acolyte" onClick={() => setPuces({ ...puces, [n]: e === 'cochee' ? 'libre' : 'cochee' })} />
          ))}
        </BlocChoix>
      </Bloc>
      <Bloc nom="PuceEffet" role="Un effet calculé d'un contenu libre, avec une croix pour le retirer.">
        <div className="puces"><PuceEffet libelle="+1 Sagesse" onRetirer={() => {}} /><PuceEffet libelle="Résistance : radiant" onRetirer={() => {}} /></div>
        <LienAjout libelle="Ajouter un effet" onClick={() => {}} />
      </Bloc>
      <Bloc nom="LienAjout" role="Ajouter un élément : lien or, ou bloc pointillé pour un élément entier.">
        <LienAjout libelle="Ajouter des dégâts" onClick={() => {}} />
        <LienAjout bloc libelle="Créer un historique" onClick={() => {}} />
      </Bloc>
      <Bloc nom="CarteOption" role="Choisir une option qui demande une explication.">
        <div className="pile" role="radiogroup" aria-label="Points de vie">
          <CarteOption nom="Moyenne fixe" resume="5 + Constitution, sans risque" choisie={option === 'moyenne'} onClick={() => setOption('moyenne')} />
          <CarteOption nom="Lancer le dé" resume="1d8 + Constitution" choisie={option === 'jet'} onClick={() => setOption('jet')} donne={['Peut faire plus', 'ou moins']} />
          <CarteOption nom="Ermite" resume="Historique créé par toi" mesContenus choisie={option === 'ermite'} onClick={() => setOption('ermite')} />
        </div>
      </Bloc>
      <Bloc nom="CarteAvantApres" role="Ce qu'un choix va changer, ancienne → nouvelle valeur.">
        <CarteAvantApres lignes={[{ nom: 'PV max', avant: 24, apres: 31 }, { nom: 'DD des sorts', aide: 'Sagesse 17 → 18', avant: 13, apres: 14 }]} />
      </Bloc>
      <Bloc nom="AssistantEtapes" role="Où on en est dans un assistant.">
        <AssistantEtapes etapes={['Classe', 'Origine', 'Caractéristiques', 'Choix', 'Détails']} actuelle={1} />
        <AssistantEtapes prefixe="Niveau 4" etapes={['PV', 'Amélioration', 'Sorts', 'Récap']} actuelle={0} />
        <AssistantEtapes etapes={['Classe', 'Origine', 'Caractéristiques', 'Choix', 'Détails']} actuelle="recap" />
      </Bloc>
      <Bloc nom="BarreAction" role="Fixée en bas d'un assistant ; le libellé dit ce qui vient.">
        <div className="demo-cadre"><BarreAction libelle="Suivant : Sorts" onClick={() => {}} onRetour={() => {}} /></div>
        <div className="demo-cadre"><BarreAction libelle="Suivant : Détails" onClick={() => {}} desactive raison="Choisis encore 1 compétence." /></div>
      </Bloc>
      <Bloc nom="EnteteSousEcran" role="En-tête d'un sous-écran avec retour.">
        <div className="demo-cadre"><SousEcran titre="Réglages" onRetour={() => {}}><p className="doux">Contenu</p></SousEcran></div>
      </Bloc>
      <Bloc nom="BarreOnglets" role="Les 5 onglets, en bas de l'écran.">
        <div className="demo-cadre demo-onglets"><BarreOnglets actif={onglet} onChange={setOnglet} /></div>
      </Bloc>
    </div>
  )
}

export default function Composants() {
  const [vue, setVue] = useState<'clair' | 'sombre' | 'deux'>('deux')
  return (
    <div className="page-composants">
      <header className="pile">
        <h1>Composants</h1>
        <p className="doux">Les 30 composants du design system « Fiche D&amp;D », avec le code de l’app. Page cachée : <code>#composants</code>.</p>
        <Segmente libelle="Thème" valeur={vue} onChange={setVue} options={[{ id: 'deux', libelle: 'Les deux' }, { id: 'clair', libelle: 'Clair' }, { id: 'sombre', libelle: 'Sombre' }]} />
        <a href="#">Revenir à l’app</a>
      </header>
      <div className={`composants-colonnes${vue === 'deux' ? ' deux' : ''}`}>
        {vue !== 'sombre' && <div className="theme-clair colonne"><Catalogue /></div>}
        {vue !== 'clair' && <div className="theme-sombre colonne"><Catalogue /></div>}
      </div>
    </div>
  )
}

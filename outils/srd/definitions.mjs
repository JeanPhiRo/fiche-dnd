// Ce que le texte du SRD ne dit pas de façon lisible par la machine : colonnes de la table de classe,
// incantation, options et effets des aptitudes. Le reste (traits de base, table 1-20, textes) est lu dans le SRD.

const utilisations = (nombre, recharge, extra = {}) => ({ type: 'utilisations', nombre, recharge, ...extra })

export const CLERC = {
  id: 'clerc',
  nom: 'Clerc',
  incantation: { caracteristique: 'sag', focaliseur: 'symbole-sacre', preparation: 'repos-long', liste: 'clerc' },
  colonnes: [
    { id: 'conduit-divin', nom: 'Conduit divin' },
    { id: 'sorts-mineurs', nom: 'Sorts mineurs' },
    { id: 'sorts-prepares', nom: 'Sorts préparés' },
  ],
  aptitudes: {
    'ordre-divin': {
      options: [
        { id: 'protecteur', nom: 'Protecteur', effets: [{ type: 'maitrise', domaine: 'armes', valeurs: ['guerre'] }, { type: 'maitrise', domaine: 'armures', valeurs: ['lourde'] }] },
        { id: 'thaumaturge', nom: 'Thaumaturge', effets: [{ type: 'special', code: 'sort-mineur-en-plus' }, { type: 'special', code: 'thaumaturge-competences' }] },
      ],
    },
    'conduit-divin': { effets: [utilisations({ colonne: 'conduit-divin' }, 'repos-long', { reposCourt: 1 })] },
    'impacts-benis': {
      options: [
        { id: 'impact-divin', nom: 'Impact divin', effets: [{ type: 'special', code: 'impact-divin' }] },
        { id: 'incantation-puissante', nom: 'Incantation puissante', effets: [{ type: 'special', code: 'incantation-puissante' }] },
      ],
    },
    'amelioration-de-caracteristique': { effets: [{ type: 'special', code: 'don-general' }] },
    'faveur-epique': { effets: [{ type: 'special', code: 'don-epique' }] },
  },
  sousClasse: {
    id: 'domaine-de-la-vie',
    nom: 'Domaine de la Vie',
    repere: 'Sous-classe de Clerc : Domaine',
    fin: 'Druide',
    sortsToujoursPrepares: {
      3: ['aide', 'benediction', 'restauration-partielle', 'soins'],
      5: ['mot-de-guerison-de-groupe', 'retour-a-la-vie'],
      7: ['aura-de-vie', 'protection-contre-la-mort'],
      9: ['restauration-supreme', 'soins-de-groupe'],
    },
    aptitudes: {
      'disciple-de-la-vie': { effets: [{ type: 'special', code: 'disciple-de-la-vie' }] },
      survivance: { effets: [{ type: 'special', code: 'option-conduit-divin' }] },
    },
  },
}

export const GUERRIER = {
  id: 'guerrier',
  nom: 'Guerrier',
  colonnes: [
    { id: 'second-souffle', nom: 'Second souffle' },
    { id: 'bottes-d-arme', nom: 'Bottes d’arme' },
  ],
  aptitudes: {
    'style-de-combat': { effets: [{ type: 'special', code: 'don-style' }] },
    'second-souffle': { effets: [utilisations({ colonne: 'second-souffle' }, 'repos-long', { reposCourt: 1 })] },
    'bottes-d-arme': { effets: [{ type: 'special', code: 'bottes-d-arme' }] },
    fougue: { effets: [utilisations({ parNiveau: { 2: 1, 17: 2 } }, 'repos-court')] },
    'amelioration-de-caracteristique': { effets: [{ type: 'special', code: 'don-general' }] },
    'attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 2 }] },
    inflexible: { effets: [utilisations({ parNiveau: { 9: 1, 13: 2, 17: 3 } }, 'repos-long')] },
    'double-attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 3 }] },
    'triple-attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 4 }] },
    'faveur-epique': { effets: [{ type: 'special', code: 'don-epique' }] },
  },
  sousClasse: {
    id: 'champion',
    nom: 'Champion',
    fin: 'Magicien',
    aptitudes: {
      'critique-ameliore': { effets: [{ type: 'special', code: 'critique', valeur: 19 }] },
      'style-de-combat-supplementaire': { effets: [{ type: 'special', code: 'don-style' }] },
      'heros-du-champ-d-honneur': { effets: [{ type: 'special', code: 'inspiration-debut-de-tour' }] },
      'critique-superieur': { effets: [{ type: 'special', code: 'critique', valeur: 18 }] },
    },
  },
}

// Lot 7 : classes martiales. `de: 'faces'` : la colonne garde les faces du dé (Arts martiaux 1d8 → 8) ;
// sinon le nombre de dés (Attaque sournoise 3d6 → 3).
const don = (code) => ({ effets: [{ type: 'special', code }] })
const sauvegardes = (valeurs) => ({ effets: [{ type: 'maitrise', domaine: 'sauvegarde', valeurs }] })

export const BARBARE = {
  // La table du SRD dit « Bond agressif », le texte « Bond instinctif ».
  alias: { 'bond-agressif': 'bond-instinctif' },
  id: 'barbare',
  nom: 'Barbare',
  colonnes: [
    { id: 'rages', nom: 'Rages' },
    { id: 'degats-de-rage', nom: 'Dégâts de Rage' },
    { id: 'bottes-d-arme', nom: 'Bottes d’arme' },
  ],
  aptitudes: {
    rage: { effets: [utilisations({ colonne: 'rages' }, 'repos-long', { reposCourt: 1 }), { type: 'special', code: 'rage' }] },
    'defense-sans-armure': { effets: [{ type: 'special', code: 'defense-sans-armure-con' }] },
    'bottes-d-arme': don('bottes-d-arme'),
    'savoir-primal': { effets: [{ type: 'maitrise', domaine: 'competence', choix: 1, parmi: ['athletisme', 'dressage', 'intimidation', 'nature', 'perception', 'survie'] }] },
    'amelioration-de-caracteristique': don('don-general'),
    'attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 2 }] },
    'deplacement-rapide': don('deplacement-rapide'),
    'faveur-epique': don('don-epique'),
    'champion-primitif': { effets: [{ type: 'special', code: 'champion-primitif' }] },
  },
  sousClasse: {
    id: 'voie-du-berserker',
    nom: 'Voie du Berserker',
    repere: 'Sous-classe de Barbare :',
    fin: 'Barde',
    aptitudes: {
      frenesie: don('frenesie'),
    },
  },
}

export const MOINE = {
  id: 'moine',
  nom: 'Moine',
  colonnes: [
    { id: 'arts-martiaux', nom: 'Arts martiaux', de: 'faces' },
    { id: 'points-de-credo', nom: 'Points de Credo' },
    { id: 'deplacement-sans-armure', nom: 'Déplacement sans armure' },
  ],
  aptitudes: {
    'arts-martiaux': don('arts-martiaux'),
    'defense-sans-armure': don('defense-sans-armure-sag'),
    'credo-du-moine': { effets: [utilisations({ colonne: 'points-de-credo' }, 'repos-court'), { type: 'special', code: 'dd-credo' }] },
    'deplacement-sans-armure': don('deplacement-sans-armure'),
    'metabolisme-surnaturel': { effets: [utilisations(1, 'repos-long')] },
    'amelioration-de-caracteristique': don('don-general'),
    'attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 2 }] },
    'survivant-discipline': sauvegardes(['for', 'dex', 'con', 'int', 'sag', 'cha']),
    'faveur-epique': don('don-epique'),
    'esprit-et-corps': don('esprit-et-corps'),
  },
  sousClasse: {
    id: 'credo-de-la-paume',
    nom: 'Credo de la Paume',
    repere: 'Sous-classe de Moine : Credo de',
    fin: 'Occultiste',
    aptitudes: {
      'plenitude-physique': { effets: [utilisations({ carac: 'sag' }, 'repos-long')] },
    },
  },
}

export const ROUBLARD = {
  id: 'roublard',
  nom: 'Roublard',
  colonnes: [{ id: 'attaque-sournoise', nom: 'Attaque sournoise' }],
  aptitudes: {
    expertise: { effets: [{ type: 'special', code: 'expertise', nombre: 2 }] },
    'argot-des-voleurs': don('argot-des-voleurs'),
    'attaque-sournoise': don('attaque-sournoise'),
    'bottes-d-arme': don('bottes-d-arme'),
    'amelioration-de-caracteristique': don('don-general'),
    'esprit-fuyant': sauvegardes(['sag', 'cha']),
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'voleur',
    nom: 'Voleur',
    repere: 'Sous-classe de Roublard : Voleur',
    fin: 'Origines des',
  },
}

// Lot 8a : paladin, rôdeur, druide, barde. `emplacementsMax` : les demi-lanceurs n'ont que 5 colonnes d'emplacements.
// `preparation` (RM53) : 'repos-long' = tout changer ; 'un-repos-long' = un sort par repos long ; 'un-niveau' = un sort par niveau.
const sort = (id, extra = {}) => ({ type: 'sort', sort: id, toujoursPrepare: true, ...extra })
const parNiveau = (f) => Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i + 1, f(i + 1)]))
const terre = (id, nom, sorts) => ({ id, nom, effets: Object.entries(sorts).flatMap(([n, l]) => l.map((s) => sort(s, { niveau: Number(n) }))) })

export const PALADIN = {
  id: 'paladin',
  nom: 'Paladin',
  emplacementsMax: 5,
  incantation: { caracteristique: 'cha', focaliseur: 'symbole-sacre', preparation: 'un-repos-long', liste: 'paladin' },
  colonnes: [{ id: 'conduit-divin', nom: 'Conduit divin' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    'imposition-des-mains': { effets: [utilisations({ parNiveau: parNiveau((n) => 5 * n) }, 'repos-long'), { type: 'special', code: 'reserve' }] },
    'bottes-d-arme': don('bottes-d-arme'),
    'style-de-combat': don('don-style'),
    'chatiment-de-paladin': { caracteristiqueIncantation: ['cha'], effets: [sort('chatiment-divin', { gratuit: 'repos-long' })] },
    'conduit-divin': { effets: [utilisations({ colonne: 'conduit-divin' }, 'repos-long', { reposCourt: 1 })] },
    'amelioration-de-caracteristique': don('don-general'),
    'attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 2 }] },
    'fidele-destrier': { caracteristiqueIncantation: ['cha'], effets: [sort('appel-de-destrier', { gratuit: 'repos-long' })] },
    'aura-de-protection': don('aura-de-protection'),
    'abjuration-d-ennemis': don('option-conduit-divin'),
    'frappes-radiantes': don('frappes-radiantes'),
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'serment-de-devotion',
    nom: 'Serment de Dévotion',
    repere: 'Sous-classe de Paladin :',
    fin: 'Rôdeur',
    sortsToujoursPrepares: {
      3: ['bouclier-de-la-foi', 'protection-contre-le-mal-et-le-bien'],
      5: ['aide', 'zone-de-verite'],
      9: ['dissipation-de-la-magie', 'lueur-d-espoir'],
      13: ['gardien-de-la-foi', 'liberte-de-mouvement'],
      17: ['colonne-de-flamme', 'communion'],
    },
    aptitudes: {
      'arme-sacree': don('option-conduit-divin'),
      'nimbe-sacre': { effets: [utilisations(1, 'repos-long')] },
    },
  },
}

export const RODEUR = {
  id: 'rodeur',
  nom: 'Rôdeur',
  emplacementsMax: 5,
  incantation: { caracteristique: 'sag', focaliseur: 'focaliseur-druidique', preparation: 'un-repos-long', liste: 'rodeur' },
  colonnes: [{ id: 'ennemi-jure', nom: 'Ennemi juré' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    'ennemi-jure': { caracteristiqueIncantation: ['sag'], effets: [sort('marque-du-chasseur'), utilisations({ colonne: 'ennemi-jure' }, 'repos-long')] },
    'bottes-d-arme': don('bottes-d-arme'),
    'fin-explorateur': { effets: [{ type: 'special', code: 'expertise', nombre: 1 }] },
    'style-de-combat': don('don-style'),
    'amelioration-de-caracteristique': don('don-general'),
    'attaque-supplementaire': { effets: [{ type: 'special', code: 'attaques', nombre: 2 }] },
    arpenteur: don('deplacement-rapide'),
    expertise: { effets: [{ type: 'special', code: 'expertise', nombre: 2 }] },
    infatigable: { effets: [utilisations({ carac: 'sag' }, 'repos-long')] },
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'chasseur',
    nom: 'Chasseur',
    repere: 'Sous-classe de Rôdeur :',
    fin: 'Roublard',
    aptitudes: {
      'proie-du-chasseur': { options: [{ id: 'fleau-des-colosses', nom: 'Fléau des colosses' }, { id: 'briseur-de-hordes', nom: 'Briseur de hordes' }] },
      'tactiques-defensives': { options: [{ id: 'cauchemar-de-la-horde', nom: 'Cauchemar de la horde' }, { id: 'defense-contre-les-attaques-multiples', nom: 'Défense contre les attaques multiples' }] },
    },
  },
}

export const DRUIDE = {
  id: 'druide',
  nom: 'Druide',
  incantation: { caracteristique: 'sag', focaliseur: 'focaliseur-druidique', preparation: 'repos-long', liste: 'druide' },
  colonnes: [{ id: 'forme-sauvage', nom: 'Forme sauvage' }, { id: 'sorts-mineurs', nom: 'Sorts mineurs' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    druidique: { caracteristiqueIncantation: ['sag'], effets: [sort('communication-avec-les-animaux'), { type: 'special', code: 'druidique' }] },
    'ordre-primitif': {
      options: [
        { id: 'mage', nom: 'Mage', effets: [{ type: 'special', code: 'sort-mineur-en-plus' }, { type: 'special', code: 'mage-primitif-competences' }] },
        { id: 'gardien', nom: 'Gardien', effets: [{ type: 'maitrise', domaine: 'armes', valeurs: ['guerre'] }, { type: 'maitrise', domaine: 'armures', valeurs: ['intermediaire'] }] },
      ],
    },
    'forme-sauvage': { effets: [utilisations({ colonne: 'forme-sauvage' }, 'repos-long', { reposCourt: 1 })] },
    'amelioration-de-caracteristique': don('don-general'),
    'regain-sauvage': { effets: [utilisations(1, 'repos-long')] },
    'fureur-elementaire': { options: [{ id: 'frappe-primitive', nom: 'Frappe primitive' }, { id: 'sorts-mineurs-puissants', nom: 'Sorts mineurs puissants' }] },
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'cercle-de-la-terre',
    nom: 'Cercle de la Terre',
    repere: 'Sous-classe de Druide :',
    fin: 'Ensorceleur',
    aptitudes: {
      'sorts-du-cercle-de-la-terre': {
        caracteristiqueIncantation: ['sag'],
        options: [
          terre('terres-arides', 'Terres arides', { 3: ['flou', 'mains-brulantes', 'trait-de-feu'], 5: ['boule-de-feu'], 7: ['fletrissement'], 9: ['mur-de-pierre'] }),
          terre('terres-polaires', 'Terres polaires', { 3: ['immobilisation-de-personne', 'nappe-de-brouillard', 'rayon-de-givre'], 5: ['tempete-de-neige'], 7: ['tempete-de-grele'], 9: ['cone-de-froid'] }),
          terre('terres-temperees', 'Terres tempérées', { 3: ['foulee-brumeuse', 'poigne-electrique', 'sommeil'], 5: ['eclair'], 7: ['liberte-de-mouvement'], 9: ['passage-par-les-arbres'] }),
          terre('terres-tropicales', 'Terres tropicales', { 3: ['aspersion-acide', 'rayon-empoisonne', 'toile-d-araignee'], 5: ['nuage-nauseabond'], 7: ['metamorphose'], 9: ['fleau-d-insectes'] }),
        ],
      },
      'aval-de-la-terre': {},
      ressourcement: { effets: [utilisations(1, 'repos-long')] },
      'protege-de-dame-nature': { effets: [{ type: 'resistance', degats: 'terrain' }] },
    },
  },
}

export const BARDE = {
  id: 'barde',
  nom: 'Barde',
  incantation: { caracteristique: 'cha', focaliseur: 'instrument-de-musique', preparation: 'un-niveau', liste: 'barde' },
  colonnes: [{ id: 'de-bardique', nom: 'Dé bardique', de: 'faces' }, { id: 'sorts-mineurs', nom: 'Sorts mineurs' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    'inspiration-bardique': { effets: [utilisations({ carac: 'cha' }, 'repos-long', { courtDesNiveau: 5 }), { type: 'special', code: 'de-bardique' }] },
    expertise: { effets: [{ type: 'special', code: 'expertise', nombre: 2 }] },
    'touche-a-tout': don('touche-a-tout'),
    'amelioration-de-caracteristique': don('don-general'),
    'secrets-magiques': don('secrets-magiques'),
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'college-du-savoir',
    nom: 'Collège du Savoir',
    repere: 'Sous-classe de Barde :',
    fin: 'Clerc',
    aptitudes: {
      'maitrises-supplementaires': { effets: [{ type: 'maitrise', domaine: 'competence', choix: 3 }] },
    },
  },
}

// ---------- Lot 8b : magicien, ensorceleur, occultiste ----------
// Les options (métamagies, manifestations) sont lues dans le SRD par outils/classes-lot8b.mjs ;
// ici, seulement ce que l'app en calcule (effets) et ce que le texte ne dit pas de façon lisible.
const gratuit = (id, extra = {}) => sort(id, { gratuit: 'a-volonte', ...extra })

export const MAGICIEN = {
  id: 'magicien',
  nom: 'Magicien',
  incantation: { caracteristique: 'int', focaliseur: 'focaliseur-arcanique', preparation: 'repos-long', liste: 'magicien', grimoire: true },
  colonnes: [{ id: 'sorts-mineurs', nom: 'Sorts mineurs' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    'restauration-magique': { effets: [utilisations(1, 'repos-long'), { type: 'special', code: 'restauration-magique' }] },
    erudition: { effets: [{ type: 'special', code: 'expertise', nombre: 1 }] },
    'amelioration-de-caracteristique': don('don-general'),
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'evocateur',
    nom: 'Évocateur',
    repere: 'Sous-classe de Magicien : Évocateur',
    fin: 'Moine',
    aptitudes: {
      'evocateur-erudit': { effets: [{ type: 'special', code: 'evocateur-erudit' }] },
      'evocation-amelioree': { effets: [{ type: 'special', code: 'evocation-amelioree' }] },
      'surcharge-magique': { effets: [utilisations(1, 'repos-long')] },
    },
  },
}

const AFFINITES = ['acide', 'feu', 'foudre', 'froid', 'poison']
export const ENSORCELEUR = {
  id: 'ensorceleur',
  nom: 'Ensorceleur',
  du: 'de l’',
  incantation: { caracteristique: 'cha', focaliseur: 'focaliseur-arcanique', preparation: 'un-niveau', liste: 'ensorceleur' },
  colonnes: [{ id: 'points-de-sorcellerie', nom: 'Points de sorcellerie' }, { id: 'sorts-mineurs', nom: 'Sorts mineurs' }, { id: 'sorts-prepares', nom: 'Sorts préparés' }],
  aptitudes: {
    'sorcellerie-innee': { effets: [utilisations(2, 'repos-long'), { type: 'special', code: 'sorcellerie-innee' }] },
    'reserve-arcanique': { effets: [utilisations({ colonne: 'points-de-sorcellerie' }, 'repos-long'), { type: 'special', code: 'points-de-sorcellerie' }] },
    metamagie: { choixMultiples: 2 },
    'amelioration-de-caracteristique': don('don-general'),
    'restauration-ensorcelee': { effets: [utilisations(1, 'repos-long'), { type: 'special', code: 'restauration-ensorcelee' }] },
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'sorcellerie-draconique',
    nom: 'Sorcellerie draconique',
    repere: 'Sous-classe d’Ensorceleur :',
    fin: 'Guerrier',
    sortsToujoursPrepares: {
      3: ['injonction', 'modification-d-apparence', 'orbe-chromatique', 'souffle-du-dragon'],
      5: ['terreur', 'vol'],
      7: ['charme-monstre', 'oeil-du-mage'],
      9: ['convocation-de-dragon', 'mythes-et-legendes'],
    },
    aptitudes: {
      'resistance-draconique': { effets: [{ type: 'bonus', cible: 'pv-max-par-niveau', valeur: 1 }, { type: 'special', code: 'defense-sans-armure-cha' }] },
      'affinite-elementaire': { options: AFFINITES.map((d) => ({ id: `affinite-${d}`, nom: d[0].toUpperCase() + d.slice(1), effets: [{ type: 'resistance', degats: d }] })) },
      'ailes-draconiques': { effets: [utilisations(1, 'repos-long')] },
      'compagnon-draconique': { caracteristiqueIncantation: ['cha'], effets: [sort('convocation-de-dragon', { gratuit: 'repos-long' })] },
    },
  },
}

// Manifestations que l'app calcule : un sort à volonté (ou 1 fois par repos long), une attaque de plus.
const MANIFESTATIONS = {
  'armure-d-ombres': [gratuit('armure-du-mage')],
  'mille-visages': [gratuit('deguisement')],
  'maitre-des-formes': [gratuit('modification-d-apparence')],
  'maitre-des-ombres': [gratuit('invisibilite')],
  'murmures-de-la-tombe': [gratuit('communication-avec-les-morts')],
  'pacte-de-la-chaine': [gratuit('appel-de-familier')],
  'pas-aerien': [gratuit('levitation')],
  'royaumes-lointains': [gratuit('oeil-du-mage')],
  'saut-d-outre-monde': [gratuit('saut')],
  'vigueur-fielonne': [gratuit('simulacre-de-vie')],
  'visions-embrumees': [gratuit('image-silencieuse')],
  'present-des-profondeurs': [sort('respiration-aquatique', { gratuit: 'repos-long' })],
  'decharge-dechirante': [{ type: 'special', code: 'decharge-dechirante' }],
}
export const OCCULTISTE = {
  id: 'occultiste',
  nom: 'Occultiste',
  du: 'de l’',
  emplacementsMax: 0,
  incantation: { caracteristique: 'cha', focaliseur: 'focaliseur-arcanique', preparation: 'un-niveau', liste: 'occultiste', pacte: true },
  colonnes: [{ id: 'manifestations', nom: 'Manifestations occultes' }, { id: 'sorts-mineurs', nom: 'Sorts mineurs' }, { id: 'sorts-prepares', nom: 'Sorts préparés' },
    { id: 'emplacements-pacte', nom: 'Emplacements de sort' }, { id: 'niveau-pacte', nom: 'Niveau des emplacements' }],
  alias: Object.fromEntries([6, 7, 8, 9].map((n) => [`arcanum-mystique-sort-du-${n}e-niveau`, 'arcanum-mystique'])),
  manifestations: MANIFESTATIONS,
  aptitudes: {
    'manifestations-occultes': { choixMultiples: { colonne: 'manifestations' }, caracteristiqueIncantation: ['cha'] },
    'rouerie-magique': { effets: [utilisations(1, 'repos-long'), { type: 'special', code: 'rouerie-magique' }] },
    'amelioration-de-caracteristique': don('don-general'),
    'communication-avec-le-protecteur': { caracteristiqueIncantation: ['cha'], effets: [sort('contact-avec-les-plans', { gratuit: 'repos-long' })] },
    'arcanum-mystique': { caracteristiqueIncantation: ['cha'], effets: [{ type: 'special', code: 'arcanum-mystique' }] },
    'faveur-epique': don('don-epique'),
  },
  sousClasse: {
    id: 'protecteur-fielon',
    nom: 'Protecteur Fiélon',
    repere: 'Sous-classe d’Occultiste :',
    fin: 'Paladin',
    sortsToujoursPrepares: {
      3: ['injonction', 'mains-brulantes', 'rayon-ardent', 'suggestion'],
      5: ['boule-de-feu', 'nuage-nauseabond'],
      7: ['bouclier-de-feu', 'mur-de-feu'],
      9: ['fleau-d-insectes', 'quete'],
    },
    aptitudes: {
      'chance-du-tenebreux': { effets: [utilisations({ carac: 'cha' }, 'repos-long')] },
      'traversee-des-enfers': { effets: [utilisations(1, 'repos-long')] },
    },
  },
}

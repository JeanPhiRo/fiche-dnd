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

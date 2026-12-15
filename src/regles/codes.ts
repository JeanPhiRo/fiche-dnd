// Les calculs dédiés : chaque code « special » du référentiel est ici, avec ce qui le traite.
// Un test vérifie que le référentiel n'emploie aucun code absent de cette liste (aucun oubli silencieux).
export const CODES: Record<string, { traitement: 'calcul' | 'choix' | 'texte'; ou: string }> = {
  'disciple-de-la-vie': { traitement: 'calcul', ou: 'sorts.ts : effetSort (soins + 2 + niveau d’emplacement)' },
  'option-conduit-divin': { traitement: 'calcul', ou: 'repos.ts : optionsConduit (Survivance)' },
  'sort-mineur-en-plus': { traitement: 'calcul', ou: 'sorts.ts : sortsMineursMax (Thaumaturge)' },
  'thaumaturge-competences': { traitement: 'calcul', ou: 'caracteristiques.ts : competencesCalculees (Arcanes, Religion)' },
  'initiative-maitrise': { traitement: 'calcul', ou: 'defense.ts : initiative (Vigilant)' },
  'inspiration-repos-long': { traitement: 'calcul', ou: 'repos.ts : reposLong (Ingénieux)' },
  attaques: { traitement: 'calcul', ou: 'combat.ts : nombreAttaques' },
  critique: { traitement: 'calcul', ou: 'combat.ts : critiqueSur (Champion)' },
  'bottes-d-arme': { traitement: 'calcul', ou: 'combat.ts : bottesMax et ligneArme (DD de la botte)' },
  'initie-a-la-magie': { traitement: 'choix', ou: 'sorts choisis rangés dans p.sorts (source « don »), sort gratuit 1×/repos long' },
  'don-origine': { traitement: 'choix', ou: 'don choisi rangé dans p.choix, puis lu par effetsActifs' },
  'don-general': { traitement: 'choix', ou: 'don choisi rangé dans p.choix, puis lu par effetsActifs' },
  'don-style': { traitement: 'choix', ou: 'don choisi rangé dans p.choix, puis lu par effetsActifs' },
  'don-epique': { traitement: 'choix', ou: 'don choisi rangé dans p.choix, puis lu par effetsActifs' },
  'incantation-puissante': { traitement: 'calcul', ou: 'sorts.ts : effetSort (+ modificateur de Sagesse aux sorts mineurs de Clerc)' },
  // L'app ne suit pas les tours de combat : rappel en texte seulement (décision du lot 2).
  'inspiration-debut-de-tour': { traitement: 'texte', ou: 'Héros du champ d’honneur, affiché en texte' },
  'impact-divin': { traitement: 'texte', ou: 'Impacts bénis : 1d8 nécrotiques ou radiants une fois par tour, affiché en texte' },
}

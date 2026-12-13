# Fiche D&D

Fiche de personnage D&D 2024 pour téléphone : une application web installable (PWA) qui fonctionne hors ligne. Tout reste sur le téléphone : ni serveur, ni compte.

Adresse : https://jeanphiro.github.io/fiche-dnd/

## Lancer, tester, publier

```sh
npm ci          # installe les dépendances (versions figées)
npm run dev     # lance l'app en local
npm test        # tests du moteur de règles
npm run build   # construit l'app dans dist/
npm run tokens  # régénère src/styles/tokens.css depuis le design system
```

Chaque envoi sur `main` lance les tests puis publie sur GitHub Pages. Si un test échoue, rien n'est publié.

## Organisation

- `src/ecrans/` : un dossier par écran
- `src/composants/` : composants du design system « Fiche D&D »
- `src/etat/` : personnage ouvert, dés, préférences
- `src/regles/` : le moteur de règles, un fichier par famille (chaque règle a son test dans `tests/`)
- `src/donnees/` : base du téléphone, export, import
- `src/styles/` : tokens du design system (clair et sombre)
- `referentiel/` : le SRD 5.2.1 en JSON
- `outils/` : scripts (tokens, extraction du SRD)

## Licence des règles

Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l’adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse https://creativecommons.org/licenses/by/4.0/legalcode.

Compatible avec la cinquième édition.

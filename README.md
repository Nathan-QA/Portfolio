# Nathan Tandille · Portfolio

Site statique bilingue en HTML, CSS et JavaScript. Aucune compilation nécessaire.

## Tester la branche

Depuis la racine du dépôt, lancer `python -m http.server 8080 --bind 127.0.0.1` avec Python 3, puis ouvrir [l’accueil local](http://127.0.0.1:8080/). Le serveur permet de charger les modules et les fichiers JSON.

- Faites défiler lentement la scène puis remontez sur ordinateur et sur téléphone. Le bouton soleil ou lune change le thème. La préférence système de réduction des animations conserve la scène fixe.
- Ouvrez [Bretagne](http://127.0.0.1:8080/#project=distant-shore-bretagne) puis le [chapitre sur le guidage](http://127.0.0.1:8080/#case=distant-shore-readability&chapter=3). Vérifiez l’actualisation, le retour arrière et le changement de langue.
- Testez les flèches et Échap dans la galerie. Sur mobile, balayez une image horizontalement.
- Survolez la vignette de PYLA et ouvrez sa fiche. La bande-annonce doit démarrer sans son. En mode de réduction des animations, le lecteur est disponible sur la fiche avec démarrage manuel. Les vidéos YouTube nécessitent un serveur HTTP et une connexion.
- Dans Compétences, passez de Production à Design puis QA et suivez le lien vers un exemple. Vérifiez le retour, le téléchargement du CV et la copie de l’adresse.
- Ouvrez [le billet sur ClickUp](http://127.0.0.1:8080/#post=pyla-clickup), changez de langue et testez les liens de fin de billet.

Avec Node 22.12 ou plus récent, lancer `node tests/portfolio.mjs` pour contrôler les liens internes des études, les contenus dans les deux langues et les chemins des médias.

## Modifier le contenu

Le manifeste `content/content_manifest.json` définit les projets et leur ordre. Le premier est mis en avant. Les fiches, les études et les compétences restent dans `content/`. Chaque fiche contient son résumé et son introduction. Les raccourcis des fiches sont dans `js/config.js`. Dans le sommaire de chaque étude, l’introduction compte comme premier chapitre.

Les billets bilingues sont dans `content/posts.json`. Les champs `project` et `chapter` donnent les liens de lecture associés. Les trois vues de compétences sont dans `content/skills.json`. Chaque exemple indique le numéro du chapitre et ses libellés français et anglais.

Les versions WebP de la bannière, de l’arbre et du portrait sont dérivées des originaux PNG conservés dans `assets/`. Les deux planches de feuilles d’origine servent à l’animation. Voir [les sources des images](IMAGE_SOURCES.md).

# Nathan Tandille · Portfolio

Site statique bilingue en HTML, CSS et JavaScript. Aucune compilation nécessaire.

## Tester la branche

Depuis la racine du dépôt, lancer `python -m http.server 8080 --bind 127.0.0.1` avec Python 3, puis ouvrir [l’accueil local](http://127.0.0.1:8080/). Le serveur permet de charger les modules et les fichiers JSON.

- Sur ordinateur, faites défiler la scène pour voir l’arbre descendre et disparaître, puis remontez. En mode de réduction des animations, il reste fixe. Sur téléphone, vérifiez en portrait et en paysage que l’aquarelle apparaît sans arbre animé ni feuilles. Le bouton soleil ou lune change le thème sur tous les écrans.
- Ouvrez [Bretagne](http://127.0.0.1:8080/#project=distant-shore-bretagne) puis le [chapitre sur le guidage](http://127.0.0.1:8080/#case=distant-shore-readability&chapter=3). Vérifiez l’actualisation, le retour arrière et le changement de langue.
- Testez les flèches et Échap dans la galerie. Sur mobile, balayez une image horizontalement.
- Survolez la vignette de PYLA et ouvrez sa fiche. La bande-annonce doit démarrer sans son. En mode de réduction des animations, le lecteur est disponible sur la fiche avec démarrage manuel. Les vidéos YouTube nécessitent un serveur HTTP et une connexion.
- Dans Compétences, passez de Production à Design puis QA et suivez le lien vers un exemple. Vérifiez le retour, le téléchargement du CV et la copie de l’adresse.
- Depuis l’accueil, ouvrez une fiche puis un billet dans la même fenêtre. Le bouton Retour remonte d’une étape. Fermer, Échap et le clic sur le fond rendent la main à la carte d’origine. Si la galerie est ouverte, Échap ferme d’abord la galerie.
- Ouvrez [un passage du billet sur ClickUp](http://127.0.0.1:8080/#post=pyla-clickup&part=4) dans un nouvel onglet. Le lien direct ouvre une page entière. Testez le sommaire, le changement de langue en cours de lecture et les liens de fin de billet.
- Vérifiez les [recommandations](http://127.0.0.1:8080/#recommendations) à la suite du parcours, sur mobile et ordinateur.

Avec Node 22.12 ou plus récent, lancer `node tests/portfolio.mjs` pour contrôler les liens internes des études, les contenus dans les deux langues et les chemins des médias.

Pour les tests mobiles facultatifs, démarrer le serveur local ci-dessus et lancer `node tests/mobile.cjs` avec Playwright, Chromium et WebKit installés. La suite teste les fenêtres, le retour navigateur, les gestes de galerie, les rotations et les préférences d’animation. Elle contrôle la configuration du lecteur avec une page de substitution, sans solliciter YouTube.

## Modifier le contenu

Le manifeste `content/content_manifest.json` définit les projets et leur ordre. Le premier est mis en avant. Les fiches, les études et les compétences restent dans `content/`. Chaque fiche contient son résumé et son introduction. Les raccourcis des fiches sont dans `js/config.js`. Dans le sommaire de chaque étude, l’introduction compte comme premier chapitre.

Les billets bilingues sont dans `content/posts.json`. Les champs `project` et `chapter` donnent les liens de lecture associés. Le sommaire utilise `part`, qui commence à 1. Garder les mêmes paragraphes, figures et exemples dans les deux langues permet de préserver la position de lecture pendant la traduction. Les trois vues de compétences sont dans `content/skills.json`. Chaque exemple indique le numéro du chapitre et ses libellés français et anglais.

Les versions WebP de la bannière, de l’arbre et du portrait sont dérivées des originaux PNG conservés dans `assets/`. Les deux planches de feuilles d’origine servent à l’animation. Les quatre illustrations de PYLA et les trois captures de Long Time A Girl ont des copies WebP de 1 520 px pour les petits écrans. Les originaux restent disponibles sur grand écran lorsque le navigateur sait les décoder. Voir [les sources des images](IMAGE_SOURCES.md).

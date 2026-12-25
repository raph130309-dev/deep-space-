# DEEP SPACE

**Investigate the unknown.**

DEEP SPACE est un prototype de plateforme d'exploration et d'investigation scientifique de l'Univers. Le projet vise à rendre les données astronomiques accessibles au grand public, sans confondre anomalie, hypothèse et découverte confirmée.

## Prototype actuel

- Centre de contrôle responsive.
- Navigation entre le centre de contrôle, SIGNAL et les enquêtes guidées.
- SIGNAL : recherche d'observations TESS publiques par identifiant TIC via l'API MAST.
- SIGNAL : vérification du TIC dans la table Planetary Systems (PS) de la NASA Exoplanet Archive pour repérer les planètes confirmées déjà répertoriées.\n- SIGNAL : récupération du produit `_lc.fits`, lecture du tableau FITS côté navigateur et extraction de `TIME`, `PDCSAP_FLUX` (ou `SAP_FLUX`) et `QUALITY`.\n- SIGNAL : import local d'un fichier CSV avec une colonne temps et une colonne luminosité.
- Détection exploratoire de creux locaux par médiane glissante et écart absolu médian (MAD), avec regroupement de points consécutifs.
- Visualisation de la courbe et export d'un rapport CSV.
- Les fichiers importés sont traités dans le navigateur ; ils ne sont pas envoyés à un serveur.

## Essayer SIGNAL

1. Ouvrir l'application.
2. Aller dans **SIGNAL**.
3. Importer le fichier `data/demo-light-curve.csv` du dépôt.
4. Laisser les index de colonnes à `0` pour le temps et `1` pour la luminosité.
5. Lancer l'analyse.

Le jeu de données est synthétique et sert uniquement à tester l'interface. Il ne constitue pas une observation astronomique réelle.

## Publication

Le site est un prototype statique (HTML, CSS, JavaScript). Il peut être publié gratuitement avec GitHub Pages depuis la branche `main`, dossier `/(root)`.

Après activation de GitHub Pages, l'URL attendue est :

`https://raph130309-dev.github.io/deep-space-/`

## Connexion aux archives TESS\n\nLa recherche TIC interroge le service public MAST `Mast.Caom.Filtered` et renvoie des observations de type série temporelle de la collection TESS. Les liens ouvrent le portail officiel MAST pour consulter les produits et leurs métadonnées. Les fichiers de courbe de lumière TESS sont distribués au format FITS. SIGNAL lit désormais le tableau binaire FITS dans le navigateur, utilise `PDCSAP_FLUX` si disponible (sinon `SAP_FLUX`) et conserve par défaut les cadences dont `QUALITY` vaut zéro. Ce filtre strict peut écarter des cadences supplémentaires ; les critères qualité devront être affinés et validés avant toute analyse scientifique.\n\nLa vérification complémentaire interroge la table `ps` de la NASA Exoplanet Archive via son service TAP et le champ `tic_id`. Une absence de résultat dans cette table ne prouve pas l'absence de candidats non confirmés ou de signal intéressant.

## Limites scientifiques

Le détecteur de creux est un filtre exploratoire simplifié : médiane glissante, dispersion robuste estimée par MAD, seuil de 3 sigma et regroupement des points consécutifs. La fenêtre dépend du nombre de mesures. Il ne modélise pas les transits, ne corrige pas systématiquement les tendances, ne traite pas les données manquantes de manière avancée et ne valide pas les événements TESS. Les candidats doivent être examinés avec des méthodes adaptées et confrontés aux catalogues connus. La prochaine étape scientifique consiste à tester les appels aux archives en navigateur, à valider la lecture FITS sur plusieurs observations et à confronter chaque candidat aux catalogues et aux explications connues.

## Structure

- `index.html` — structure de l'application.
- `styles.css` — interface responsive.
- `app.js` — navigation et analyse CSV locale.
- `data/demo-light-curve.csv` — données synthétiques de démonstration.

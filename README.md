# DEEP SPACE

**Investigate the unknown.**

DEEP SPACE est un prototype de plateforme d'exploration et d'investigation scientifique de l'Univers. Le projet vise à rendre les données astronomiques accessibles au grand public, sans confondre anomalie, hypothèse et découverte confirmée.

## Prototype actuel

- Centre de contrôle responsive.
- Navigation entre le centre de contrôle, SIGNAL et les enquêtes guidées.
- SIGNAL : recherche d'observations TESS publiques par identifiant TIC via l'API MAST.
- SIGNAL : vérification du TIC dans la table Planetary Systems (PS) de la NASA Exoplanet Archive pour repérer les planètes confirmées déjà répertoriées.
- SIGNAL : récupération du produit `_lc.fits`, lecture du tableau FITS côté navigateur et extraction de `TIME`, `PDCSAP_FLUX` (ou `SAP_FLUX`) et `QUALITY`.
- SIGNAL : import local d'un fichier CSV avec une colonne temps et une colonne luminosité.
- Détection exploratoire de creux locaux par médiane glissante et écart absolu médian (MAD), avec regroupement de points consécutifs.
- Estimation prudente de la récurrence des creux détectés.
- Prétraitement exploratoire de la courbe par médianes robustes segmentées pour atténuer les tendances lentes avant le BLS.
- Recherche BLS simplifiée sur la courbe prétraitée : repliement de phase, fenêtres de phase, période, durée, profondeur et SNR exploratoire.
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

## Connexion aux archives TESS

La recherche TIC interroge le service public MAST `Mast.Caom.Filtered` et renvoie des observations de type série temporelle de la collection TESS. Les liens ouvrent le portail officiel MAST pour consulter les produits et leurs métadonnées. Les fichiers de courbe de lumière TESS sont distribués au format FITS. SIGNAL lit désormais le tableau binaire FITS dans le navigateur, utilise `PDCSAP_FLUX` si disponible (sinon `SAP_FLUX`) et applique par défaut le masque de qualité `21183` documenté pour les courbes TESS SPOC. Les cadences rejetées, conservées malgré un indicateur non bloquant et les valeurs invalides sont comptabilisées dans le dossier d'investigation. Le masque reste paramétrable dans le lecteur.

La vérification complémentaire interroge la table `ps` de la NASA Exoplanet Archive via son service TAP et le champ `tic_id`. Une absence de résultat dans cette table ne prouve pas l'absence de candidats non confirmés ou de signal intéressant.

## Limites scientifiques

Le détecteur de creux est un filtre exploratoire simplifié : médiane glissante, dispersion robuste estimée par MAD, seuil de 3 sigma et regroupement des points consécutifs. La fenêtre dépend du nombre de mesures. Il ne modélise pas les transits, ne corrige pas systématiquement les tendances, ne traite pas les données manquantes de manière avancée et ne valide pas les événements TESS. Les candidats doivent être examinés avec des méthodes adaptées et confrontés aux catalogues connus. Un test automatisé d'intégration télécharge une vraie courbe FITS publique depuis MAST et vérifie le décodage de ses cadences. Les diagnostics morphologiques ajoutés à SIGNAL décrivent seulement si un creux est bref, relativement équilibré ou asymétrique ; ils ne déterminent pas sa cause. L'estimation de récurrence compare uniquement les intervalles entre les creux déjà détectés : elle exige au moins trois événements et utilise un seuil heuristique de dispersion. La recherche BLS simplifiée analyse la courbe complète mais reste exploratoire : grille de périodes et fenêtres de phase discrètes. Un candidat doit désormais être couvert par au moins deux cycles distincts observés, afin qu'un creux isolé ne soit pas présenté comme un signal périodique ; cette condition réduit un faux positif simple mais ne constitue pas une validation astrophysique. Le prétraitement actuel utilise des médianes par segments et une interpolation linéaire : il atténue certaines tendances lentes mais ne remplace pas un detrending astrophysique validé, et peut modifier des événements très larges ou des séries irrégulièrement échantillonnées. Il n'effectue pas d'estimation statistique complète des faux positifs. La validation scientifique exige encore des tests sur plusieurs cibles et secteurs, la vérification des tendances, des pixels et des indicateurs instrumentaux. Les tests BLS incluent désormais des contrôles négatifs synthétiques (variabilité sinusoïdale, bruit et creux isolé) ; même lorsqu'une fenêtre périodique ressort, le résultat est explicitement marqué comme non validé et ne peut pas être interprété comme une confirmation de transit.

## Structure

- `index.html` — structure de l'application.
- `styles.css` — interface responsive.
- `app.js` — navigation, analyse exploratoire, recherche MAST et dossier d'investigation.
- `signal-periodicity.js` — estimation exploratoire des intervalles entre événements.
- `signal-detrend.js` — retrait exploratoire des tendances lentes par médianes segmentées.
- `signal-bls.js` — recherche BLS simplifiée après prétraitement.
- `tests/signal-bls.test.cjs` — tests sur un transit synthétique et contrôles négatifs (variabilité stellaire sinusoïdale, bruit, creux isolé).
- `tests/signal-detrend.test.cjs` — tests du prétraitement des tendances.
- `tests/signal-periodicity.test.cjs` — tests de la récurrence.
- `data/demo-light-curve.csv` — données synthétiques de démonstration.

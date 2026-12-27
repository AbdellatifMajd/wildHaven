# Import des expériences et des cartes

Ajoute dans une application en cours d'exécution :

- les deux excursions `jbel-tasghimout-summit-hiking-adventure` et
  `horse-riding-ouirgane-high-atlas` (`experiences/*.json`), **en brouillon** ;
- la carte de chaque expérience du catalogue (`maps/*.json`), **masquée** et « À relire ».
  Sources, coordonnées et points à confirmer : [CARTES.md](CARTES.md).

Le script passe par l'API du dashboard : mêmes contrôles, même stockage des photos et même
rafraîchissement du site qu'une saisie à la main. Il n'écrit jamais directement dans la base.

## Lancer l'import

Il faut l'application démarrée avec les migrations appliquées, un compte ADMIN
(`ADMIN_EMAIL` et `ADMIN_PASSWORD`, lus dans `.env` ou dans le terminal) et les quatre photos
dans `import/media/` (voir plus bas). Dans un second terminal :

```bash
npm run import:experiences -- --dry-run   # simulation : rien n'est écrit
npm run import:experiences                # import
npm run import:experiences                # relance : tout est « déjà importée, identique »
```

| Option | Effet |
|---|---|
| `--dry-run` | Annonce ce qui serait fait, sans rien écrire |
| `--force <slug>` | Remplace les textes et la carte de cette expérience par ceux des fichiers. Répétable |
| `--url <adresse>` | Autre serveur (par défaut `http://localhost:3000`) |
| `--allow-remote` | Obligatoire si l'adresse n'est pas locale |

## Ce que le script respecte

- **Pas de doublon** : une expérience existe déjà si son slug est pris, ou si une autre porte le
  même titre (sans tenir compte des accents ni des majuscules).
- **Modifications manuelles protégées** : ce qui existe n'est jamais modifié. Le script nomme
  les champs différents et s'arrête là, sauf avec `--force`.
- **`--force` ne touche ni aux photos ni à la publication** de l'expérience. La carte remplacée
  redevient masquée et « À relire ».
- **Rien n'est publié.** La publication se fait dans le dashboard, expérience par expérience.
- Une interruption est sans conséquence : relancer termine le travail.

## Champs non fournis par le client

Rien n'a été inventé. Ces champs restent vides et sont signalés dans le dashboard.

| Champ | Valeur importée | Affichage public |
|---|---|---|
| Prix et tarifs | `priceFrom: 0`, aucun tarif | Aucun prix, et jamais « gratuit ». Le dashboard affiche « Prix non renseigné » |
| Niveau | `level: 0` | Aucun niveau |
| Nombre de jours | `days: 1`, minimum exigé par le schéma | « 1 jour » pour Tasghimout ; « 5 formules » pour le cheval |
| Heures, durée de marche, dénivelé | absents | Rien n'est affiché |

## Photos (`import/media/`)

Ce dossier est **ignoré par git** : tant que les droits ne sont pas confirmés, ces photos ne
doivent pas entrer dans l'historique du dépôt. Le patch le crée ; sur une autre machine, copiez-y
les quatre fichiers avant de lancer l'import.

| Fichier | Original fourni | Usage | À vérifier avant publication |
|---|---|---|---|
| `ouirgane-village.webp` | `02-ouirgane-village.jpeg`, sans sa bande noire de 5 pixels en haut | Couverture, cheval | Autorisation ; enfants et cavaliers visibles |
| `ouirgane-sentier.webp` | `03-ouirgane-sentier.webp` | Galerie, cheval | Autorisation ; marque « ✦ » de Gemini : image créée ou retouchée par IA |
| `ouirgane-cavalieres.webp` | `04-ouirgane-cavalieres.webp` | Galerie, cheval | Autorisation des deux cavalières, reconnaissables |
| `tasghimout-sommet.webp` | `05-tasghimout-sommet.webp` | Couverture, Tasghimout | Que le sommet est bien le Jbel Tasghimout ; autorisation des 17 personnes environ |

Elles ne font qu'environ 720 px de large : un original d'au moins 2 000 px serait plus net sur
grand écran. On les remplace dans l'onglet « Images ».

## Publier ensuite

1. Onglets « Général » et « Programme » : compléter le prix, relire les textes. Onglet
   « Traductions » : faire relire le français et l'espagnol.
2. Onglet « Images » : remplacer ou valider les photos.
3. Onglet « Carte et itinéraire » : vérifier les étapes avec le guide, passer l'état à
   « Vérifiée », puis activer « Afficher la carte sur le site ».
4. Onglet « Général » : activer « Publier sur le site ». La page `/excursions` et le filtre
   « Excursions » apparaissent dès la première excursion publiée.

## Serveur distant

À lancer depuis un poste qui a le dépôt (`npm ci`), sur l'adresse du dashboard : le domaine
public refuse `/api/admin/*`.

```bash
ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run import:experiences -- \
  --url https://admin.wildheaven.ma --allow-remote --dry-run
```

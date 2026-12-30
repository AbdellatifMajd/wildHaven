# Mettre en ligne, sauvegarder, revenir en arrière

Tout passe par un seul script, `./deploy.sh`, à lancer **sur le serveur**, dans le dossier du site.

| Commande | Effet |
|---|---|
| `./deploy.sh` | Sauvegarde, construit la nouvelle version, met la base à jour, redémarre le site |
| `./deploy.sh backup` | Sauvegarde la base et les photos dans `backups/` |
| `./deploy.sh status` | Montre l'état du site et les versions gardées pour un retour arrière |
| `./deploy.sh logs` | Affiche les journaux en direct (Ctrl + C pour sortir) |
| `./deploy.sh rollback` | Remet la version précédente. Les données ne changent pas |
| `./deploy.sh restore <fichier>` | Remet une copie de la base ou des photos |

## Ce qui tourne sur le serveur

| Conteneur | Rôle | Données gardées (volume Docker) |
|---|---|---|
| `app` | Le site et le dashboard | `wildheaven_uploads` (photos envoyées), `wildheaven_image-cache` (photos redimensionnées) |
| `db` | MariaDB 10.11, invisible depuis Internet | `wildheaven_db-data` |
| `caddy` | HTTPS et certificats automatiques | `wildheaven_caddy-data`, `wildheaven_caddy-config` |

Seul `wildheaven_image-cache` peut être supprimé sans perte : il se remplit tout seul.

## Trouver le dossier du site

```bash
ssh root@191.215.45.43
docker compose ls        # la colonne CONFIG FILES donne le dossier
cd <dossier>
```

## Mettre à jour

### 1. Sauvegarder, et garder une copie ailleurs

Sur le serveur :

```bash
df -h . && docker system df      # il faut au moins 4 Go libres
./deploy.sh backup
ls -lht backups | head -3        # les deux plus récents : la base et les photos
```

Le fichier `db-<date>` doit peser au moins 20 Ko. Plus petit, il est vide : arrêtez-vous là.

Sur votre ordinateur, avec la date affichée par la commande précédente :

```bash
mkdir -p ~/WildHavenBackups && chmod 700 ~/WildHavenBackups
scp -p "root@191.215.45.43:<dossier>/backups/*-<date>.*" "root@191.215.45.43:<dossier>/.env.production" ~/WildHavenBackups/
```

Ces fichiers contiennent les coordonnées des clients et les mots de passe du site : ne les partagez pas.

Avant une grosse mise à jour, prenez aussi un instantané du serveur dans hPanel (VPS → Sauvegardes).
Le restaurer remplace **tout** le serveur : c'est le dernier recours.

### 2. Envoyer le code

Si le dossier du serveur est un dépôt git (`git status` répond) et que la version est sur GitHub :

```bash
git fetch && git switch <branche> && git pull --ff-only
```

Sinon, depuis le dossier du projet sur votre ordinateur. Vérifiez d'abord que rien n'a été changé ni ajouté à la main sur
le serveur : ce serait remplacé ou retiré. Placez-vous sur la version en ligne (`git switch main`) et lancez cette
commande, qui ne modifie rien et **ne doit rien afficher** :

```bash
rsync -rcni --delete \
  --exclude .git --exclude node_modules --exclude .next --exclude storage --exclude backups --exclude '.env*' \
  --exclude import/media --exclude public/uploads --exclude next-env.d.ts --exclude '*.tsbuildinfo' \
  --exclude .DS_Store --exclude .vscode \
  ./ root@191.215.45.43:<dossier>/ | grep -E '^([<>]f|\*deleting)'
```

Un fichier du serveur à garder, par exemple `docker-compose.override.yml`, demande un `--exclude` de plus dans les
deux commandes. Envoyez ensuite la nouvelle version (`git switch <branche>`) :

```bash
rsync -av --delete \
  --exclude .git --exclude node_modules --exclude .next --exclude storage --exclude backups --exclude '.env*' \
  --exclude import/media --exclude public/uploads --exclude next-env.d.ts --exclude '*.tsbuildinfo' \
  --exclude .DS_Store --exclude .vscode \
  ./ root@191.215.45.43:<dossier>/
```

`--delete` retire du serveur ce qui n'est pas sur votre ordinateur, sauf les `--exclude` : gardez-les tous. Ils
protègent les photos, les sauvegardes et `.env.production`.

### 3. Déployer

```bash
./deploy.sh
```

Choisissez une heure calme : le site est coupé un court moment au changement de version. Si la
construction ou la mise à jour de la base échoue, l'ancienne version reste en ligne et le script dit
quoi faire.

### 4. Vérifier

```bash
for u in https://wildhaven.ma/ https://wildhaven.ma/fr https://wildhaven.ma/es https://wildhaven.ma/treks \
  https://wildhaven.ma/excursions https://wildhaven.ma/sitemap.xml https://wildhaven.ma/robots.txt \
  https://wildhaven.ma/api/health https://admin.wildhaven.ma/login; do curl -s -o /dev/null -w "%{http_code} $u\n" "$u"; done
curl -s -o /dev/null -w "%{http_code} (404 attendu)\n" https://wildhaven.ma/treks/nexiste-pas
```

Tout doit répondre 200, sauf la dernière ligne. Puis, à la main : se connecter au dashboard, ouvrir une
expérience, l'enregistrer sans rien changer, regarder ses photos sur le site et envoyer une demande d'essai.

## Revenir à la version précédente

```bash
./deploy.sh rollback              # la version d'avant
./deploy.sh status                # les versions gardées (les 3 dernières), et celle en service
./deploy.sh rollback <date>       # l'une d'elles
```

Les données ne bougent pas : les mises à jour de la base ne font qu'ajouter, l'ancienne version
fonctionne donc avec la base à jour. Une nouvelle commande `./deploy.sh rollback` revient à la version
que vous venez de quitter, sauf si celle-ci ne démarrait pas : elle n'est alors pas gardée.

Si aucune version n'est gardée, remettez l'ancien code dans le dossier (étape 2), puis lancez `./deploy.sh`.

## Sauvegarder et restaurer

`./deploy.sh` commence toujours par une sauvegarde et s'arrête si elle échoue. Les 14 dernières sont gardées.

**Chaque nuit, automatiquement.** Sur le serveur, `crontab -e`, puis cette ligne :

```
17 3 * * * cd <dossier> && ./deploy.sh backup >> backups/backup.log 2>&1
```

Une sauvegarde qui reste sur le serveur disparaît avec lui : copiez-en une ailleurs chaque semaine (étape 1).

**Remettre une copie.** La commande demande de taper `YES`. Pour la base, elle sauvegarde ensuite l'état
actuel ; pour les photos, lancez d'abord `./deploy.sh backup`.

```bash
./deploy.sh restore backups/db-<date>.sql.gz          # la base : ce qui a été écrit depuis est perdu
./deploy.sh restore backups/uploads-<date>.tar.gz     # les photos : celles ajoutées depuis restent
```

**Serveur perdu.** Sur le nouveau : installez Docker, remettez le code et `.env.production`, créez
`backups/` avec les deux fichiers sauvegardés, lancez `./deploy.sh`, puis les deux commandes `restore`.
Faites enfin pointer les trois adresses (`wildhaven.ma`, `www`, `admin`) vers lui.

## Réglages (`.env.production`)

Créé au premier lancement avec des secrets aléatoires. Chaque ligne est expliquée dans
[production.env.example](production.env.example), et les services facultatifs dans
[.env.example](../.env.example) : assistant de rédaction, recherche de lieux, calcul d'itinéraires.
Une ligne vide est toujours sans danger.

```bash
nano .env.production
docker compose --env-file .env.production up -d app      # applique le changement
```

`NEXT_PUBLIC_MAP_STYLE_URL`, `SITE_URL` et les domaines demandent un `./deploy.sh` complet.

- `DB_PASSWORD` et `DB_ROOT_PASSWORD` : **ne plus y toucher** après le premier lancement, le site ne
  pourrait plus ouvrir sa base.
- `JWT_SECRET` : le changer déconnecte tout le monde et annule les liens d'avis déjà envoyés.

## Première installation

1. Trois enregistrements DNS de type A vers le serveur : `wildhaven.ma`, `www.wildhaven.ma`, `admin.wildhaven.ma`.
2. Les ports 80 et 443 ouverts, [Docker](https://docs.docker.com/engine/install/) installé avec son module `compose`.
3. Le code dans un dossier du serveur, puis `./deploy.sh`. Le mot de passe du premier administrateur
   s'affiche une seule fois. Changez-le après la première connexion.

## Quand quelque chose ne va pas

| Message ou symptôme | Que faire |
|---|---|
| « The deployment stopped before any change » | Rien n'a changé. Lire l'erreur au-dessus, corriger, relancer |
| « A migration failed » | L'ancienne version tourne toujours. Lancer la commande `restore` affichée, puis demander une version corrigée |
| « The new version does not start » | `./deploy.sh rollback`, puis envoyer la sortie de `./deploy.sh logs` au développeur |
| « Only … GB free on the disk » | `docker system df`, puis `docker image prune` et `docker builder prune`. Jamais d'option `--volumes` |
| « .env.production is missing but the database exists » | Remettre la copie de ce fichier. Ne pas en créer un nouveau |
| « … does not resolve yet » ou « points to … » | L'adresse ne pointe pas vers ce serveur : corriger le DNS chez le registraire |
| Le certificat HTTPS n'arrive pas | Vérifier le DNS et les ports 80 et 443, puis `./deploy.sh logs` |

## À ne jamais faire

- `docker compose down -v`, `docker volume rm`, `docker system prune --volumes` : ils effacent la base et les photos.
- `prisma migrate reset` ou `prisma db push` sur la base du site.
- Supprimer ou renommer un dossier de `prisma/migrations/` : la base se souvient de leurs noms.

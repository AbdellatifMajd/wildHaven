# Wild Haven

Une seule application Next.js sert le site public, [wildhaven.ma](https://wildhaven.ma) (anglais, français,
espagnol), et son dashboard, `admin.wildhaven.ma`. Elle lit et écrit une seule base MySQL ou MariaDB, avec Prisma.

| Document | Pour |
|---|---|
| [README-DASHBOARD.md](README-DASHBOARD.md) | Comprendre le site et le dashboard : organisation du code, règles, choix |
| [deploy/README.md](deploy/README.md) | Mettre en ligne, sauvegarder, revenir en arrière |
| [.env.example](.env.example) | Les réglages en local, expliqués ligne par ligne |
| [import/README.md](import/README.md) | L'import des deux excursions et des cartes de décembre 2026 |

## Démarrer en local

Il faut Node.js 24 et MySQL 8 (ou plus récent) ou MariaDB 10.11, comme en production.

Copier `.env.example` vers `.env` et y remplir `DATABASE_URL`, `JWT_SECRET` et `ADMIN_PASSWORD`, puis :

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

`migrate deploy` crée les tables et le contenu du site, `db seed` le premier administrateur et, sur une base
neuve, les brouillons des guides de voyage.

Le site est sur <http://localhost:3000>, le dashboard sur <http://localhost:3000/login>.

`npm run dev` refait chaque page à chaque visite pour montrer les changements du code : il est lent. Pour voir le
site à sa vraie vitesse, comme en production : `npm run preview`.

## Vérifier avant de livrer

```bash
npm run lint
npx next typegen && npx tsc --noEmit
npm test
npm run build
```

## Trois règles

- La base ne change que par une migration de `prisma/migrations/`, qui ajoute sans rien supprimer :
  l'ancienne version doit pouvoir revenir sans perte. Jamais de `prisma migrate reset` ni de `prisma db push`
  sur une base qui compte.
- L'adresse d'une page publiée ne change pas. Si elle doit changer, l'ancienne redirige vers la nouvelle.
- Aucun secret dans le dépôt : `.env` et `.env.production` restent sur la machine qui les utilise.

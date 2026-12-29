# Wild Heaven — site public et dashboard d'administration

Une seule application Next.js sert le site public (`wildhaven.ma`) et le dashboard
(`admin.wildhaven.ma`). Le site public remplace l'ancien site statique
(`../wild-heaven-website`, généré par `build.py`) : ses données sont maintenant en base.

Interface d'administration branchée sur l'API existante de la branche `backend`.
Le backend n'a pas été modifié : les écarts constatés sont listés en fin de document,
avec un correctif proposé pour chacun.

## Démarrage

```bash
npm install
npx prisma generate
npx prisma migrate deploy   # schéma + import des données de l'ancien site
npx prisma db seed          # premier administrateur
npm run dev                 # site : http://localhost:3000 · dashboard : http://localhost:3000/login
```

`npm run build` ne se connecte pas à la base : les pages du site public lisent les voyages
et les coordonnées à la requête (`connection()` puis cache `use cache`), dans des
`<Suspense>`. `DATABASE_URL` doit seulement être défini (`prisma.config.ts` l'exige).

Variables d'environnement (`.env`, inchangées côté backend) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion MySQL (backend) |
| `JWT_SECRET` | Signature des tokens (backend) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Premier administrateur (`npx prisma db seed`) |
| `NEXT_PUBLIC_SITE_URL` | URL du site public, ex. `https://wildhaven.ma` (balises Open Graph, aperçus SEO, redirections) |
| `ADMIN_URL` | URL du dashboard, ex. `https://admin.wildhaven.ma`. Sans elle (développement), tout est servi sur le même hôte |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Facultative. Style MapLibre du fond de carte (par défaut OpenFreeMap). Figée au build |
| `GEOCODER_URL` | Facultative. Adresse `/search` d'un serveur Nominatim pour la recherche de lieux (par défaut celui d'OpenStreetMap) |

Pour tester les deux hôtes en local : `NEXT_PUBLIC_SITE_URL=http://localhost:3000` et
`ADMIN_URL=http://admin.localhost:3000` (les navigateurs résolvent `*.localhost`).

## Site public et sous-domaine

- **Deux layouts racines** : `src/app/(site)/[lang]` (site public en anglais, français et
  espagnol, `site.css` repris de l'ancien site, polices auto-hébergées) et `src/app/(dashboard)` (dashboard, Tailwind).
  Les styles ne se mélangent pas. `src/app/global-not-found.tsx` sert les 404.
- **Hôtes** (`src/proxy.ts`) : sur `ADMIN_URL`, `/` redirige vers `/admin` et les pages
  du site renvoient vers le domaine principal. Sur le domaine principal, `/admin` et
  `/login` redirigent vers `ADMIN_URL`, et `/api/admin/*` et `/api/auth/*` répondent 404.
  Le cookie de session est posé sur l'hôte admin uniquement. Derrière un reverse proxy,
  l'en-tête `Host` (ou `X-Forwarded-Host`) d'origine doit être transmis.
- **Langues** : anglais sans préfixe (`/treks`), français sous `/fr` et espagnol sous `/es`
  (`/fr/treks`). `src/proxy.ts` réécrit les chemins sans préfixe vers `/en/…` et redirige
  `/en/…` (308) vers l'URL sans préfixe : seuls `en`, `fr` et `es` atteignent `[lang]`
  (`dynamicParams` n'existe pas avec Cache Components). Textes fixes :
  `src/components/site/i18n/{en,fr,es}.ts` (l'anglais est la référence : une clé manquante
  casse le build). Dans un titre, `*mot*` = accent italique, `\n` = retour à la ligne
  (`<Rich>`). Sélecteur EN · FR · ES dans l'en-tête. Le message de réservation (WhatsApp,
  email) est rédigé dans la langue du visiteur. La page 404 globale reste en anglais.
- **Textes des voyages traduits** : colonne `translations` (JSON
  `{ fr?: {...}, es?: {...} }` : titre, description, départ, jour par jour, inclus, texte
  alternatif, titre et description SEO), onglet « Traductions » du formulaire
  d'expérience. Un champ vide affiche le texte anglais. Sans SEO traduit, une page traduite
  utilise son titre et son résumé traduits.
- **Données** : les pages lisent la base via `src/components/site/data.ts` (`use cache`,
  tags `experiences` et `settings`). Les routes admin qui modifient une expérience ou les
  paramètres appellent `refreshPublicSite` (`src/lib/cache.ts`) : le changement est
  visible au chargement suivant. La structure des textes fixes (photos, sections) est dans
  `src/components/site/content.ts`, les mots dans `src/components/site/i18n/`.
- **Excursions** : `/excursions` liste les expériences de type `EXCURSION`, chacune a sa
  page `/excursions/<slug>`. Tant qu'aucune n'est publiée, la liste redirige vers `/treks`
  (307) et le site ne montre ni filtre ni lien. Les six excursions de l'ancien site gardent
  leur redirection permanente vers `/treks` (`next.config.ts`).
- **Réservation** : avec un voyage choisi, le formulaire crée une réservation
  (`POST /api/bookings`, visible dans Réservations) ; « pas encore sûr » crée un message
  (`POST /api/contact`). WhatsApp et l'email restent proposés.
- **Anti-spam** (`src/lib/public-form.ts`, sans captcha) : `POST /api/bookings` et
  `POST /api/contact` exigent l'en-tête `Origin` du site public, refusent le champ caché
  (honeypot) rempli et limitent chaque IP à 5 envois par formulaire toutes les 10 minutes
  (compteur en mémoire : suffisant pour un seul conteneur ; Caddy remplace
  `X-Forwarded-For`, l'IP n'est donc pas falsifiable).
- **Référencement** : `src/app/robots.ts` et `src/app/sitemap.ts` (les pages publiques et
  une page par voyage publié, dans les 3 langues avec leurs liens `hreflang`, lue à la requête).
  `src/components/site/seo.ts` construit les métadonnées (canonique, `hreflang`, Open Graph, Twitter) et
  le JSON-LD (TravelAgency, TouristTrip sans prix, BreadcrumbList). Les champs SEO d'une
  expérience (titre, description, image Open Graph) servent à sa page. Un voyage inconnu,
  non publié ou du mauvais type reçoit un vrai 404 depuis `src/proxy.ts` (avec Cache
  Components, la page a déjà envoyé un 200 quand elle lit la base). Les anciennes URL
  `*.html` redirigent (308, `next.config.ts`) ; `www.` redirige vers le domaine (Caddyfile,
  enregistrement DNS A `www` nécessaire).
  Sur l'hôte admin, Caddy répond un `robots.txt` qui interdit tout et un 404 pour
  `sitemap.xml`, plus `X-Robots-Tag`.
- **Paramètres du site** (ADMIN) : email, téléphones, WhatsApp et lieu affichés sur le site
  (`SiteSettings`, une seule ligne, `GET`/`PUT /api/admin/settings`), et photo de la rubrique
  « Repas » de l'accueil avec son texte alternatif (`mealsImage` : `NULL` = photo par défaut,
  `""` = rubrique sans photo).

### Page d'une excursion

Champs de l'onglet « Programme », tous facultatifs et traduits :

| Champ | Saisie | Affichage |
|---|---|---|
| Formules (`formulas`) | Une par ligne | Choix obligatoire dans le formulaire de réservation, enregistré avec la demande et repris dans le message WhatsApp ou email |
| Jour par jour (`itinerary`) | Pour une seule journée : un moment par ligne, « Titre : texte » | Des moments de la même journée, jamais « Jour 2 » |
| En option, non inclus (`extras`, `notIncluded`) | Un élément par ligne | Listes séparées de « Inclus » |
| Informations (`details`) | Blocs séparés par une ligne vide, la première ligne est le titre | Rubriques en bas de page |

### Migration des données de l'ancien site

- `…_public_site_fields` : nouveaux champs d'expérience (`days` remplace `duration`, dont
  le premier nombre est conservé ; niveau, point de départ, jour par jour, tarifs par
  taille de groupe, réduction enfants, inclus, texte alternatif et cadrage de la photo,
  mise en avant, ordre d'affichage) et table `SiteSettings`.
- `…_import_website_data` : les 15 voyages de `data/trips.json` (publiés) et les
  coordonnées de `data/site.json`. Les prix en livres sont convertis à
  **1 £ = 12,5 MAD**, arrondis à 10 MAD (ex. 90 £ → 1 130 MAD). Un slug déjà présent en
  base n'est pas modifié. Les photos sont dans `public/images/photos/`.
- `…_treks_from_trekking_page` (18/12/2026, décision du propriétaire) : le site ne
  montre plus que les 9 treks de la page « Trekking Atlas Mountains »
  d'imlil-treks-toubkal.com, avec ses titres, son ordre et ses points de départ, sans
  prix (`pricing` vide, `priceFrom` = 0) et sans niveau quand la page n'en donne pas.
  Les treks sont mis à jour sur place (mêmes id, les réservations restent liées). Les
  excursions sont supprimées, sauf celles qui ont des réservations, seulement
  dépubliées.
- `…_trip_translations` : colonne `translations` et textes français et espagnols des
  9 treks (traduction fidèle des textes anglais, sans fait nouveau). À relire par le
  propriétaire.
- `…_trip_details_and_maps` (22/12/2026) : colonnes facultatives (formules, options, non
  inclus, informations, formule d'une réservation, photo « Repas ») et table `ExperienceMap`.
  Ajouts uniquement : la version précédente de l'application fonctionne sur ce schéma.
- `…_retire_meals_photo` (22/12/2026, demande du propriétaire) : retire des galeries et des
  images de partage la photo de groupe `hiking-ascent-mount-toubkal-02.jpg`, dont le fichier
  est supprimé. Les autres photos ne changent pas.
- `…_excursions_and_google_maps` (22/12/2026) : ajoute et **publie** les deux excursions, affiche leurs
  cartes et relie les cartes Google My Maps des treks. `npm run import:experiences` n'est plus nécessaire.
- `priceFrom` est calculé par le service : le plus bas des tarifs s'il y en a.

### Points à confirmer avec le propriétaire avant la mise en ligne

Repris de l'ancien site : prix (convertis en dirhams ici) ; téléphones et email (ce sont ceux d'Imlil
Treks) ; dîners du circuit bien-être de 8 jours ; visites de la mosquée de Tin Mal
(séisme de 2023) ; droit d'utiliser les photos (visages de clients) ; deux photos qui
semblent être des images de banque (`atlas-mountains-valley-trek.jpg`,
`atlas-morocco-well-being.jpg`) ; relecture des traductions françaises et espagnoles
(site et voyages) par une personne de langue maternelle.

## Cartes et itinéraires

Rubrique « Explore Your Journey » de chaque voyage, préparée dans l'onglet « Carte et
itinéraire » de l'expérience. Les données sont dans `ExperienceMap` (une ligne par expérience,
étapes et tracés en JSON) : le programme texte n'est jamais modifié par la carte.

- **Publication** : une carte a son propre état (Brouillon, À relire, Vérifiée) et son propre
  interrupteur, indépendants de l'expérience. Un brouillon n'est jamais public.
- **Ce que voit le visiteur** : seulement les lieux et les tracés cochés « vérifié ». S'il en
  manque, la mention « Itinéraire indicatif » s'affiche. Sans aucun lieu vérifié, la rubrique
  disparaît. Un tracé manquant n'est jamais remplacé par une ligne droite.
- **Règles** (`map.schema.ts`, appliquées par le serveur et par le formulaire) : coordonnées au
  Maroc, départ en premier et arrivée en dernier, jours dans l'ordre et dans la durée du voyage,
  80 étapes et 2 000 points par tracé au plus. Un tracé vérifié rejoint ses deux étapes (2 km
  d'écart au plus) et n'a aucun segment droit de plus de 2 km.
- **GPX et GeoJSON** : lus dans le navigateur (10 Mo au plus), coupés entre les deux étapes et
  simplifiés. Le fichier n'est pas envoyé au serveur.
- **Chargement** : la liste des étapes est rendue par le serveur, avec un croquis sans aucun
  service externe. MapLibre et les tuiles se chargent quand la carte approche de l'écran. Si les tuiles tombent en
  panne, les lieux et tracés restent affichés, avec un message.

- **Google My Maps** : si l'onglet contient un lien (`googleMap`), la page affiche cette carte à la
  place de la carte du site. Les 8 cartes de l'ancien site sont déjà reliées à leurs treks.

### Services externes et leurs conditions

| Service | Usage | À respecter |
|---|---|---|
| [OpenFreeMap](https://openfreemap.org/) | Fond de carte | Gratuit, sans clé ni quota, usage commercial autorisé, **sans garantie de disponibilité**. Autre fournisseur : `NEXT_PUBLIC_MAP_STYLE_URL` |
| [Sentinel-2 cloudless 2016](https://s2maps.eu) (EOX) | Vue satellite des pages publiques | CC BY 4.0, usage commercial autorisé, garder la mention. **Ne pas passer aux éditions 2018 et suivantes** : usage commercial interdit |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) (OpenStreetMap) | Recherche de lieux, dans le dashboard seulement | Voir ci-dessous |
| OpenStreetMap | Données des cartes | Licence ODbL : garder la mention « © OpenStreetMap » |

**Lire la [politique d'usage de Nominatim](https://operations.osmfoundation.org/policies/nominatim/)
avant toute modification de la recherche de lieux.** Le serveur public est partagé et peut
bloquer une application qui ne la respecte pas :

- une requête par seconde au plus pour toute l'application, tous administrateurs confondus ;
- un `User-Agent` qui identifie le site, et la mention d'OpenStreetMap près des résultats ;
- pas de recherche pendant la frappe, pas de requêtes systématiques ou en masse ;
- les résultats sont gardés en mémoire au lieu d'être redemandés.

`src/lib/geocoder.ts` applique ces règles avec une file d'attente en mémoire, valable pour un
seul conteneur. Avec plusieurs instances ou un usage intensif, il faut un autre serveur
(`GEOCODER_URL`).

## Import des excursions et des cartes

`npm run import:experiences` ajoute les deux excursions de décembre 2026 en brouillon et les
cartes du catalogue, masquées. Mode d'emploi : [import/README.md](import/README.md). Sources et
points à confirmer : [import/CARTES.md](import/CARTES.md).

## Mise en production (Docker)

Serveur `191.215.45.43` : les enregistrements A de `wildhaven.ma` et
`admin.wildhaven.ma` pointent vers lui, les ports 80 et 443 sont ouverts.

```bash
# sur le serveur, dans Dashboard/ (Docker + plugin compose installés)
./deploy.sh            # build, sauvegarde, migrations, seed, démarrage
./deploy.sh backup     # sauvegarde de la base et des images envoyées dans backups/
./deploy.sh status     # état des conteneurs
./deploy.sh logs       # journaux de l'app et de Caddy
```

- Au premier lancement, `deploy.sh` crée `.env.production` (secrets aléatoires, voir
  `deploy/production.env.example`) et affiche une seule fois le mot de passe du premier
  admin (`admin@wildhaven.ma`). Modifier ce fichier avant de relancer pour changer l'email.
- `docker-compose.yml` : `db` (MariaDB 10.11, non exposée), `migrate` (profil `tools` :
  `prisma migrate deploy`, puis `prisma db seed`), `app` (Next.js `output: "standalone"`,
  `node server.js`, port 3000 interne) et `caddy` (HTTPS Let's Encrypt automatique,
  `deploy/Caddyfile`, en-tête `X-Robots-Tag: noindex` sur l'admin).
- `Dockerfile` multi-étapes : `deps` → `builder` (aucune base nécessaire) → `runner`
  (utilisateur `node`, healthcheck sur `/api/experiences`) ; `migrator` contient le CLI
  Prisma. `NEXT_PUBLIC_SITE_URL` est figé au build (argument `SITE_URL`).
- Volumes à conserver : `wildheaven_db-data` (base), `wildheaven_uploads` (images
  envoyées), `wildheaven_caddy-data` (certificats). Chaque déploiement sauvegarde d'abord
  la base et les uploads dans `backups/` (14 dernières copies). Restauration de la base :
  `gunzip -c backups/db-….sql.gz | docker compose --env-file .env.production exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" wildheaven'`.

## Architecture

```
src/
├── app/
│   ├── (site)/                      Site public (layout racine, 6 pages, site.css)
│   ├── (dashboard)/(auth)/login/    Page de connexion
│   ├── (dashboard)/admin/           Dashboard (layout + 1 page.tsx légère par écran)
│   └── uploads/[...path]/           Sert les fichiers envoyés (storage/uploads)
├── components/
│   ├── site/                        Composants, données et textes du site public (journey/ : carte)
│   ├── map/                         Carte MapLibre commune au site et à l'éditeur
│   ├── ui/                          Primitives shadcn/ui (Radix + Tailwind)
│   ├── layout/                      Sidebar, header, breadcrumbs, langue, menu profil
│   ├── auth/                        Connexion, SessionGate, RoleGuard
│   ├── providers/                   Store + i18n + toasts (rendu navigateur)
│   ├── shared/                      DataTable, filtres, pagination, états, uploaders, SEO, Tiptap…
│   └── experiences|blogs|bookings|testimonials|contact-messages|users/
├── hooks/                           useListControls, usePermissions, useFormatters…
├── store/                           Redux Toolkit : api/ (RTK Query), slices/ui-slice
├── i18n/                            react-i18next, locales/{fr,en}/<domaine>.json
├── types/                           DTO dérivés des modèles Prisma (imports de type uniquement)
├── utils/                           Erreurs API, FormData, Intl, permissions, validation
├── lib/ · modules/ · app/api/       Backend : services, Prisma, routes API
```

**Session.** Le JWT reste dans le cookie HttpOnly posé par `/api/auth/login` :
`fetchBaseQuery({ baseUrl: "/api", credentials: "include" })`. La réponse de login est
réduite à l'utilisateur, donc le token n'entre jamais dans Redux. `SessionGate` restaure
la session via `GET /api/admin/me` (source du rôle). Une réponse 401 de n'importe quel
endpoint invalide `CurrentUser`, ce qui provoque un nouveau contrôle puis la redirection
vers `/login?next=…`. La déconnexion recharge la page pour vider tout l'état client.

**Rendu.** Le dashboard dépend de la session du navigateur et des préférences en
`localStorage` (langue, sidebar). `AppProviders` utilise `use(browser())` (React 19.3) :
le build prérend un squelette statique, et l'interface se rend dans le navigateur.
Comme ces pages ne peuvent pas être prérendues, elles déclarent `instant = false`
(sinon la validation « instant navigation » de Cache Components signale une fausse erreur).

**Données.** RTK Query est l'unique source des données serveur. Les endpoints sont
injectés par entité (`injectEndpoints`), avec les tags `User`, `Experience`, `Blog`,
`Booking`, `Testimonial`, `ContactMessage` et `CurrentUser`. Chaque mutation invalide
les listes concernées, y compris les listes liées (titre d'expérience affiché dans les
réservations et les avis, nom d'auteur affiché sur les blogs). Redux ne contient que
l'état de la sidebar. Les formulaires utilisent `useState`.

**Validation.** Les formulaires valident avec les schémas Zod du backend lorsqu'ils
sont importables sans dépendance serveur (`auth`, `experiences`, `blogs`, `testimonials`).
Pour les utilisateurs, c'est une copie du schéma, car l'original importe l'enum Prisma.
Les messages sont traduits à partir du code de chaque erreur Zod. Les erreurs 422 du
backend s'affichent sous les champs concernés.

**Listes.** Les API renvoient des collections complètes : la recherche (sans accents ni
casse), les filtres, le tri et la pagination se font côté client (`useListControls`).
Chaque changement de filtre revient à la page 1. Cette stratégie convient à quelques
milliers d'éléments. Au-delà, il faudra une pagination serveur, qui demande une
évolution de l'API.

## Interface (design system)

- **Tokens** (`src/app/globals.css`) : palette neutre centralisée (`--app-background`,
  `--background`, `--foreground`, `--foreground-secondary`, `--muted-foreground`,
  `--border`, `--accent` pour le survol, `--selected` pour la navigation active). Le vert,
  l'orange et le rouge sont réservés aux statuts, erreurs et actions destructives.
  Échelle typographique 12 / 13 / 14 / 15 / 22 px, rayons de 4 à 6 px.
- **Surfaces opaques** : aucun fond semi-transparent ni `backdrop-filter`. Les ombres
  sont réservées aux éléments flottants (`shadow-popover`, `shadow-dialog`).
- **Couches** (`src/components/ui/layers.ts`) : z-10 pour les éléments sticky de
  l'espace de travail, z-50 pour les modales (overlay et panneau sont deux couches
  sœurs du même portail), z-60 pour les menus, listes, popovers et tooltips. Toute
  nouvelle couche flottante doit réutiliser ces constantes.
- **Composition des pages** : tout est aligné à gauche sur les mêmes marges
  (`--page-px`). En-tête : titre et description à gauche, action à droite sur la même
  ligne (`PageHeader`, `CreateButton`). Recherche, filtres et tri sur une seule ligne
  (`ListToolbar`), contenu pleine largeur, puis le nombre de résultats à gauche et la
  pagination à droite (`Pagination`). Retour à la ligne seulement quand la place manque.
- **Layout** : sidebar sur le fond de l'application, espace de travail blanc détaché
  qui porte le défilement. Rétractable sur desktop, rail d'icônes sur tablette, Sheet
  sur mobile.
- **Formulaires Expériences / Blogs** : onglets Général, Images et SEO d'un seul
  formulaire (`FormTabs`), plus Programme, Carte et itinéraire et Traductions pour une expérience. Les panneaux restent montés, et chaque champ est rattaché à
  un onglet (`*_FIELD_TABS`) pour signaler les onglets en erreur et ouvrir le premier.

## Fonctionnalités par module

- **Vue d'ensemble** (`/admin`, page d'accueil après connexion) : demandes de réservation en attente, messages des 7 derniers jours, voyages publiés, prochains départs confirmés et dernières demandes. Lien « Voir le site » dans l'en-tête, et « Voir sur le site » sur un voyage publié.

| Module | Accès | Fonctionnalités |
|---|---|---|
| Expériences | ADMIN (gestion), EDITOR (lecture) | Cartes, recherche, filtres type/statut, tri, pagination ; création et édition (FormData : ajout, remplacement, retrait et ordre des photos, cadrage de la couverture, image OG), carte et itinéraire, publication, suppression confirmée |
| Blogs | ADMIN, EDITOR | Cartes, recherche, filtre statut, tri, pagination ; éditeur Tiptap (H2/H3, gras, italique, souligné, listes, liens, citations, annuler/rétablir) ; couverture, OG, publication / brouillon |
| Réservations | ADMIN, EDITOR | Tableau trié/filtré, détail, confirmation et annulation explicites (pas de création, suppression ni modification) |
| Avis | ADMIN, EDITOR | Tableau, notes en étoiles, création et édition en dialogue, approbation, lecture complète, suppression |
| Messages | ADMIN, EDITOR | Tableau, recherche, filtre période, lecture, suppression |
| Utilisateurs | ADMIN | Tableau, filtre rôle, création et édition en dialogue (mot de passe envoyé seulement s'il est saisi), suppression ; garde-fous UI sur son propre compte et le dernier ADMIN |

Communs : interface FR/EN (choix mémorisé, dates et prix via `Intl`), états de
chargement, d'erreur, de liste vide et de recherche sans résultat, notifications
Sonner affichées après confirmation du serveur, AlertDialog avant chaque suppression,
navigation au clavier, focus sur le premier champ en erreur, design responsive
(sidebar en panneau sur mobile).

## Dépendances ajoutées

`@reduxjs/toolkit` 2.16, `react-redux` 9.3, `i18next` 27.2, `react-i18next` 18.0,
`@tiptap/react|pm|starter-kit|extensions` 3.35, `@dnd-kit/core` 6.3,
`@dnd-kit/sortable` 10.0, `@dnd-kit/utilities` 3.2, `radix-ui` 1.8, `maplibre-gl` 6.22,
`class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` 1.87,
`sonner` 2.0, `@fontsource-variable/inter` (Inter auto-hébergée via `next/font/local`,
aucun appel à Google Fonts au build) ; en dev : `tw-animate-css`.

## Tests

```bash
npm test          # cartes, galeries, formules, fichiers de l'import (Node 22 ou plus récent, sans base ni serveur)
npm run lint
npx next typegen && npx tsc --noEmit   # typegen crée les types des pages (PageProps) avant un premier build
```

## Vérifications exécutées

Contrôles refaits sur un clone neuf de la branche `backend` après `git apply` du patch :

- `npx tsc --noEmit` : 0 erreur dans le code du dashboard. Les 7 erreurs restantes
  sont préexistantes dans `src/modules/users` et `src/modules/auth` (écart n° 2).
  Avec `backend-typefix.patch` : 0 erreur.
- `npx eslint .` : 0 erreur, 0 avertissement (règles React Compiler comprises).
- `next build` : échoue uniquement sur ces erreurs backend. Avec `backend-typefix.patch`,
  le build passe : pages admin statiques (○), pages d'édition en prérendu partiel (◐),
  toutes les routes `/api` dynamiques (ƒ). Sans base de données accessible pendant le
  build, Next affiche des erreurs Prisma en tentant de prérendre `GET /api/admin/contact-messages`
  et `GET /api/blogs` ; ces routes restent dynamiques et le build réussit.
- Tests de bout en bout dans Chrome headless, sur l'API réelle et MariaDB 10.11, en
  développement puis en `next start` : connexion et redirections, restauration de
  session, session expirée → `/login?next=…` → retour, déconnexion ; création,
  édition, réordonnancement d'images au clavier, publication et suppression (dont le
  refus 409) des expériences ; blogs avec Tiptap ; confirmation et annulation des
  réservations ; avis (création, approbation, édition, suppression) ; messages ;
  utilisateurs (validation, email déjà pris, garde-fous) ; permissions EDITOR et USER ;
  bascule FR/EN persistante ; mobile 390 px sans débordement ; aucune erreur console
  hors réponses HTTP attendues.

## Écarts avec le prompt et le backend

1. ~~**Les permissions ne sont pas toutes appliquées par l'API.**~~ Corrigé :
   `GET`/`POST /api/admin/users` et `POST`/`PATCH`/`DELETE /api/admin/experiences`
   exigent ADMIN (`requireRole`), comme la matrice `utils/permissions.ts`. Le proxy refuse
   (403) le rôle USER sur `/api/admin/*`, sauf `/api/admin/me`, que le dashboard utilise
   pour afficher son écran « accès refusé ».

2. ~~**Le build échoue sur une erreur de typage préexistante.**~~ Corrigé (commit
   « synchroniser les rôles avec Prisma »). `PublicUser.role`
   (`user.repository.ts`) n'inclut pas `USER`, alors que l'enum Prisma l'inclut
   (7 erreurs `tsc`). Une fois ce type corrigé, `Role` (`lib/auth/jwt.ts`) bloque à son
   tour pour la même raison. `backend-typefix.patch` corrige les deux types (3 lignes).

3. **`POST /api/admin/blogs` exige `authorId`** dans le schéma (422 sinon), alors que la
   route le remplace par l'utilisateur du token. Le dashboard envoie l'id renvoyé par
   `/api/admin/me`, sans jamais le demander à l'utilisateur. De plus, `updateBlogSchema`
   autorise la modification de `authorId` ; le dashboard ne l'envoie jamais.
   Correctif proposé : `createBlogSchema.omit({ authorId: true })` dans la route.

4. **La route PATCH des blogs n'accepte que du JSON.** La couverture et l'image OG d'un
   article ne peuvent pas être remplacées, et le dashboard l'indique dans le formulaire.
   ~~Même limite pour les expériences.~~ Corrigé : `PATCH /api/admin/experiences/:id` accepte
   du JSON comme avant, ou du `multipart/form-data` avec les règles de la création. Un champ
   absent n'est jamais modifié.

   | Champ multipart | Sens |
   |---|---|
   | `images` (répété) | Nouveaux fichiers |
   | `imageOrder` | Galerie finale, en JSON : chemins conservés et `"file:<n>"` pour le n-ième fichier envoyé (à partir de 0). Obligatoire avec `images`. Un chemin omis est retiré |
   | `ogImage` | Fichier : remplace. Vide : efface (`null` en JSON) |
   | `map` | Carte et itinéraire, en JSON |

   Si l'enregistrement échoue, les anciennes photos restent en place et seuls les nouveaux
   fichiers sont supprimés. Une photo retirée n'est plus affichée, son fichier reste sur le
   disque : il peut servir ailleurs.

5. **Stockage des uploads.** ~~Un fichier ajouté après le build renvoyait 404.~~ Corrigé :
   les fichiers sont écrits dans `storage/uploads/` (hors de `public/`, ignoré par git) et
   servis par `src/app/uploads/[...path]` aux mêmes URL `/uploads/…`. En production,
   `storage/` doit être persistant (volume `uploads` avec Docker). Les fichiers retirés ou
   appartenant à une entité supprimée restent sur le disque.

6. **Taille des requêtes.** Le proxy s'applique à `/api/admin/*` : Next.js ne garde en
   mémoire que 10 Mo du corps d'une requête (`proxyClientMaxBodySize`) et tronque le reste
   sans erreur. Le dashboard limite donc le total des nouveaux fichiers d'un envoi à
   9,5 Mo (4 Mo maximum par image, comme `imageSchema`).

7. **Messages de contact** : il n'y a ni statut (lu / non lu) ni endpoint de réponse, donc
   pas de changement de statut dans le dashboard. Les adresses email et numéros sont de
   simples liens `mailto:` / `tel:`.

8. **Réservations** : l'API accepte n'importe quelle transition de statut et la
   modification des données client. Le dashboard propose seulement
   « En attente → Confirmée » et « En attente / Confirmée → Annulée ».

9. **Avis** : un avis lié à une expérience ne peut pas redevenir général (`experienceId:
   null` est refusé), donc l'option est désactivée en édition. Un pays effacé est envoyé
   comme `""`, car `null` est refusé.

10. **Utilisateurs** : l'API n'empêche ni de supprimer son propre compte, ni de supprimer
    ou rétrograder le dernier ADMIN, ni de changer son propre rôle. Ces garde-fous
    n'existent que dans l'interface. Supprimer un auteur d'articles renvoie 409 :
    le dashboard affiche un message dédié.

11. **Divers** : un compte supprimé dont le token est encore valide reçoit 404 sur
    `/api/admin/me`, ce qui est traité comme une session invalide. La date de
    publication d'un blog ne peut pas être effacée (`null` deviendrait 1970), donc un
    champ vide la conserve. Sur `/login`, le contrôle de session produit un 401 dans la
    console réseau lorsqu'on n'est pas connecté : c'est normal.

# Wild Haven — Dashboard d'administration

Interface d'administration branchée sur l'API existante de la branche `backend`.
Le backend n'a pas été modifié : les écarts constatés sont listés en fin de document,
avec un correctif proposé pour chacun.

## Démarrage

```bash
npm install
npx prisma generate
npm run dev            # http://localhost:3000/login
```

Variables d'environnement (`.env`, inchangées côté backend) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion MySQL (backend) |
| `JWT_SECRET` | Signature des tokens (backend) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Premier administrateur (`npx prisma db seed`) |
| `NEXT_PUBLIC_SITE_URL` | Facultative. Domaine affiché dans les aperçus SEO (sinon domaine indicatif) |

> `npm run build` échoue tant que l'erreur de typage préexistante du backend n'est pas
> corrigée (voir « Écarts » n° 2). Le patch facultatif `backend-typefix.patch` la corrige.

## Architecture

```
src/
├── app/
│   ├── (auth)/login/page.tsx        Page de connexion
│   └── admin/                       Dashboard (layout + 1 page.tsx légère par écran)
├── components/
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
├── lib/ · modules/ · app/api/       Backend existant (non modifié)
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
  formulaire (`FormTabs`). Les panneaux restent montés, et chaque champ est rattaché à
  un onglet (`*_FIELD_TABS`) pour signaler les onglets en erreur et ouvrir le premier.

## Fonctionnalités par module

| Module | Accès | Fonctionnalités |
|---|---|---|
| Expériences | ADMIN (gestion), EDITOR (lecture) | Cartes, recherche, filtres type/statut, tri, pagination ; création (FormData, galerie ordonnée, image OG), édition (JSON), publication, suppression confirmée |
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
`@dnd-kit/sortable` 10.0, `@dnd-kit/utilities` 3.2, `radix-ui` 1.8,
`class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` 1.87,
`sonner` 2.0, `@fontsource-variable/inter` (Inter auto-hébergée via `next/font/local`,
aucun appel à Google Fonts au build) ; en dev : `tw-animate-css`.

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

1. **Les permissions ne sont pas toutes appliquées par l'API** (constaté par appels réels).
   - `GET` et `POST /api/admin/users` n'appellent pas `requireRole("ADMIN")` : un EDITOR
     peut lister les comptes et **créer un administrateur** (201).
   - `POST`, `PATCH` et `DELETE /api/admin/experiences` ne vérifient aucun rôle : un
     EDITOR peut les modifier (200).
   - Un compte `USER` peut se connecter et appeler toutes les routes `/api/admin/*` : le
     proxy ne contrôle que la validité du token. Le dashboard le refuse, mais l'API non.

   Correctif proposé : `requireRole(req, "ADMIN")` dans ces routes, et refuser le rôle
   USER dans le proxy (ou au login).

2. **Le build échoue sur une erreur de typage préexistante.** `PublicUser.role`
   (`user.repository.ts`) n'inclut pas `USER`, alors que l'enum Prisma l'inclut
   (7 erreurs `tsc`). Une fois ce type corrigé, `Role` (`lib/auth/jwt.ts`) bloque à son
   tour pour la même raison. `backend-typefix.patch` corrige les deux types (3 lignes).

3. **`POST /api/admin/blogs` exige `authorId`** dans le schéma (422 sinon), alors que la
   route le remplace par l'utilisateur du token. Le dashboard envoie l'id renvoyé par
   `/api/admin/me`, sans jamais le demander à l'utilisateur. De plus, `updateBlogSchema`
   autorise la modification de `authorId` ; le dashboard ne l'envoie jamais.
   Correctif proposé : `createBlogSchema.omit({ authorId: true })` dans la route.

4. **Les routes PATCH n'acceptent que du JSON** (expériences, blogs). En édition, on peut
   réordonner ou retirer les images existantes d'une expérience, mais pas en ajouter.
   La couverture et l'image OG ne peuvent pas être remplacées, et `ogImage` ne peut pas
   être vidée (`null` refusé). Le dashboard l'indique dans le formulaire et n'invente
   aucun contrat.

5. **Stockage des uploads.** Les fichiers sont écrits dans `public/uploads` au moment de
   la requête. En production (`next start`), un fichier ajouté après le build renvoie
   **404** (vérifié). Les fichiers retirés ou appartenant à une entité supprimée restent
   sur le disque. Il faut un stockage externe, ou une route qui sert ces fichiers.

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

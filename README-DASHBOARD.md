# Comprendre le site et le dashboard

Pour la personne qui reprend le code. L'installation est dans [README.md](README.md), la mise en ligne dans
[deploy/README.md](deploy/README.md).

- [Une application, deux adresses](#une-application-deux-adresses)
- [Organisation du code](#organisation-du-code)
- [Le site public](#le-site-public)
- [Les contenus](#les-contenus)
- [Itinéraires et cartes](#itinéraires-et-cartes)
- [Assistant de rédaction](#assistant-de-rédaction)
- [Demandes, WhatsApp et messages](#demandes-whatsapp-et-messages)
- [Avis](#avis)
- [Statistiques](#statistiques)
- [Le dashboard](#le-dashboard)
- [Sécurité](#sécurité)
- [Services externes](#services-externes)
- [Vérifier un changement](#vérifier-un-changement)

## Une application, deux adresses

| Adresse | Contenu | Variable |
|---|---|---|
| `https://wildhaven.ma` | Le site, en anglais, français (`/fr`) et espagnol (`/es`) | `NEXT_PUBLIC_SITE_URL` |
| `https://admin.wildhaven.ma` | Le dashboard et ses API | `ADMIN_URL` |

`src/proxy.ts` reçoit toutes les requêtes et les répartit : le domaine public ne répond jamais aux API du
dashboard, et l'inverse. Sans `ADMIN_URL`, en local, tout est servi sur la même adresse. Pour essayer les deux
comme en production : `ADMIN_URL=http://admin.localhost:3000`.

Le site et le dashboard ont chacun leur layout racine et leurs styles, `src/app/(site)` et
`src/app/(dashboard)`. Tailwind ne sert qu'au dashboard.

## Organisation du code

```
prisma/                  Schéma, migrations, premier administrateur et brouillons des guides
src/
├── proxy.ts             Domaines, langues, vraies pages 404, redirections, en-têtes de sécurité
├── app/
│   ├── (site)/          Pages publiques et leurs feuilles de style (styles/)
│   ├── (dashboard)/     Écrans du dashboard et connexion
│   ├── (preview)/       Aperçu d'une page avant publication, affiché dans le dashboard
│   ├── api/             Routes : publiques, admin/ et auth/
│   └── uploads/         Sert les photos envoyées
├── modules/<sujet>/     Règles et données : schema (Zod), repository (Prisma), service, index
├── components/
│   ├── site/            Site public : pages, textes (i18n/), données (data.ts), référencement (seo.ts)
│   ├── content/         Pièces communes aux formulaires : champs, langues, vérifications, assistant
│   ├── map/             Carte commune au site et au dashboard
│   └── …                Un dossier par écran du dashboard ; ui/ (shadcn) et shared/ pour tous
├── lib/                 Base, cache, photos, sessions, limites d'appels, services externes
├── store/               Appels aux API (RTK Query)
├── i18n/                Textes du dashboard, en français et en anglais
└── utils/, hooks/, types/
tests/                   Le parcours complet d'une expérience, par les vraies API
```

Dans un module, `index.ts` est l'entrée côté serveur. Les fichiers `*.schema.ts` et `*.texts.ts` n'importent rien
du serveur : le dashboard valide avec les mêmes règles que l'API.

## Le site public

### Des pages complètes, gardées en cache

Le HTML envoyé contient tout : titre, textes, liens, données structurées. Une page est fabriquée à sa première
visite, puis gardée. Un changement dans le dashboard appelle `refreshPublicSite(CACHE_TAGS.…)`
([src/lib/cache.ts](src/lib/cache.ts)) et la visite suivante la refait.

Pour qu'une page le reste :

- elle lit ses données par [src/components/site/data.ts](src/components/site/data.ts) et déclare `export const instant = false` ;
- une page `[slug]` déclare aussi `generateStaticParams` avec une valeur fictive ;
- aucun `<Suspense>` ni `loading.tsx` autour d'un titre ou d'un texte : React enverrait ce contenu caché, à la fin de la page ;
- ni date du jour, ni valeur aléatoire, ni lecture sans cache ;
- une fonction `"use cache"` ne lance jamais d'erreur : elle rend `null` et la page est refaite plus tard.

La construction ne lit jamais la base (`BUILD_WITHOUT_DATABASE=1`, dans `npm run build` et dans le Dockerfile) : les
pages sont faites à leur première visite, et `deploy.sh` les visite toutes après le démarrage. Sans cette variable,
Next.js garderait les données du jour de la construction dans les pages `[slug]`, et le premier visiteur après
chaque changement les verrait.

### Adresses

- L'anglais n'a pas de préfixe : `/treks`, `/fr/treks`, `/es/treks`.
- L'adresse d'une page publiée ne change jamais toute seule. Si on la change dans le dashboard, l'ancienne est
  gardée (table `FormerSlug`) et redirige avec un code 308. De même quand un trek devient une excursion.
- Les codes 404 et 308 se décident dans `src/proxy.ts`, avec
  [src/modules/shared/addresses.ts](src/modules/shared/addresses.ts), avant que la page soit envoyée.
- Une liste vide n'existe pas : tant qu'aucune destination n'est publiée, `/destinations` répond 404 et aucun menu
  n'y mène.

### Langues

Les textes fixes sont dans `src/components/site/i18n/`, les contenus dans la base. L'anglais est la langue de
référence, dans les colonnes principales ; le français et l'espagnol sont dans `translations`.

Une page qui n'est pas traduite reste accessible et le dit. Ses textes anglais portent `lang="en"`, son adresse
canonique est la page anglaise, et elle ne figure ni dans le plan du site ni dans les `hreflang`. Elle n'a jamais
de `noindex`. Les listes ajoutent « (en anglais) » à côté de son nom.

### Référencement

[seo.ts](src/components/site/seo.ts) écrit les balises et les données structurées,
[seo-text.ts](src/components/site/seo-text.ts) les titres et les descriptions. Le dashboard utilise les mêmes
fonctions pour montrer le résultat Google. Le plan du site contient les pages, leurs langues et leurs photos.

Les données structurées ne disent que ce que la page montre. Il n'y a volontairement ni `Offer` (les prix ne sont
pas publiés), ni `Review`, ni `AggregateRating` (Google refuse les avis qu'un site publie sur lui-même), ni
`FAQPage`, ni `llms.txt`.

### Photos

`src/components/site/photo.tsx` et `next/image` : AVIF puis WebP, à la taille de l'écran, chaque taille gardée sur
le disque. Une seule photo par page est prioritaire (`isMain`), les autres attendent. Une photo remplacée a
toujours un nouveau nom. Supprimer une expérience laisse ses photos sur le disque : une sauvegarde restaurée les
retrouve.

Les photos de personnes (avis, équipe) font exception : elles sont gardées petites et montrées telles quelles, sans
`next/image`, qui en garderait des copies ([personal-photos.ts](src/utils/personal-photos.ts)). Effacer le fichier les
efface donc du site pour de bon : c'est ce qui arrive quand un voyageur retire son avis ou quand un membre de l'équipe
reprend son accord.

La photo de groupe retirée à la demande du propriétaire ne doit jamais revenir : `RETIRED_PHOTOS`, dans
[content.ts](src/components/site/content.ts), l'écarte même si la base la contient encore.

## Les contenus

| Contenu | Table | Écran | Page publique |
|---|---|---|---|
| Trek ou excursion | `Experience`, `ExperienceMap` | Expériences | `/treks/…`, `/excursions/…` |
| Destination | `Destination` | Destinations | `/destinations/…` |
| Guide de voyage | `Blog` | Guides de voyage | `/travel-guides/…` |
| Membre de l'équipe | `TeamMember` | Équipe | `/about` |
| Avis | `Testimonial`, `ReviewInvite` | Avis | `/reviews` et la page du voyage |
| Coordonnées, présentation, photo de l'accueil | `SiteSettings` (une ligne) | Paramètres | partout |

### Trois étapes pour une expérience

**L'essentiel**, **Le parcours**, **Vérifier et publier**. Un brouillon ne demande qu'un nom. Pour publier, il
faut un titre et une description en anglais, et une photo : la règle est dans
[publication.ts](src/modules/experiences/publication.ts), la même pour l'écran et pour l'API. Tout le reste est un
conseil et ne bloque jamais.

Chaque texte est déclaré une seule fois, avec sa longueur maximale, dans `*.texts.ts`
([expériences](src/modules/experiences/experience.texts.ts),
[destinations](src/modules/destinations/destination.texts.ts), [guides](src/modules/blogs/guide.texts.ts),
[équipe](src/modules/team/team.texts.ts)). Les formulaires, les traductions, les contrôles et l'assistant lisent
cette liste : pour ajouter un texte, on commence là.

« Je rédige en » choisit la langue des champs : celle du dashboard au départ, puis la dernière choisie, gardée par
le navigateur ([use-writing-locale.ts](src/hooks/use-writing-locale.ts)). Partout dans le dashboard, un contenu porte
son nom dans cette langue, ou dans la seule où il est écrit ([names.ts](src/modules/shared/names.ts)).

Le serveur remplit seul ce que le formulaire ne demande pas : adresse de la page, durée, titre et description pour
Google, image de partage, ordre dans la liste.

### Champs peu utiles à l'écran

Adresse de la page, image de partage et prix internes sont repliés dans « Options avancées », à la dernière étape.
Rien n'a été retiré de la base, et un enregistrement n'envoie que ce qui a changé : une valeur que l'écran ne montre
pas, ou que personne n'a touchée, reste telle quelle. C'est le cas de `featured`, de la distance et de la montée du
voyage, et des altitudes, photos, notes et chiffres des étapes et des tronçons.

### Ordre des expériences

L'accueil montre les dernières publiées, de la plus récente à la plus ancienne, treks puis excursions
(`newestFirst`, dans [trip.ts](src/components/site/trip.ts)). La date est celle de la première publication
(`publishedAt`) : masquer une page puis la remontrer ne la change pas. À date égale, et dans les pages « Treks » et
« Excursions », l'ordre est celui de la liste du dashboard.

### Aperçu

L'aperçu est la vraie page publique, dans un cadre du dashboard (`src/app/(preview)`), avec les valeurs en cours
de saisie. Rien n'est envoyé au serveur.

## Itinéraires et cartes

`ExperienceMap` garde les étapes d'un voyage, dans l'ordre et par journée. Une étape a un nom, et souvent une
position. Un tronçon relie deux étapes.

| Ce que la page montre | D'où cela vient |
|---|---|
| Un lieu sur la carte | Une personne a cliqué « C'est bien ici » (`verified`) |
| Un trait plein, « à titre indicatif » | Le chemin qu'un service a calculé entre deux lieux confirmés (`computed`) |
| Un trait fin en pointillés | Aucun chemin trouvé : une liaison qui donne l'ordre des lieux, et la légende le dit |
| Un drapeau vert, un drapeau à damier | Le premier et le dernier lieu |
| « Tracé GPS confirmé par notre équipe » | Un fichier GPX ajouté quand le dashboard les lisait (`recorded`). Un tracé fait à la main (`drawn`) reste « à titre indicatif » |

Dans le dashboard, on ne donne que le départ, l'arrivée et les lieux entre les deux. Dès que deux lieux voisins sont
confirmés, leur chemin est demandé au service, un à la fois
([use-tracing.ts](src/components/experiences/route/use-tracing.ts), règles dans
[tracing.ts](src/components/experiences/map/tracing.ts)). Un détour, une ligne droite ou une réponse qui n'arrive pas
laissent la liaison. Un voyage déjà enregistré ne change jamais tout seul : le bouton « Tracer les chemins » demande
ceux qui lui manquent. La ligne du site et celle du dashboard viennent de la même fonction, `trackOf`
([track.ts](src/components/site/journey/track.ts)).

Une ligne droite n'est jamais présentée comme un chemin. [map.schema.ts](src/modules/experiences/map.schema.ts)
refuse un tracé confirmé qui a moins de trois points ou un segment droit de plus de 2 km, sur l'écran comme dans
l'API.

La recherche de lieux propose d'abord ceux que l'équipe a déjà confirmés, puis ceux d'OpenStreetMap par notre
serveur. Un lieu introuvable se pose à la main sur la carte. Ni latitude, ni longitude, ni distance ne sont
demandées.

Les cartes Google My Maps des voyages existants restent affichées. Aucune n'est nécessaire pour un nouveau voyage.

Sur le site, une carte se charge après un clic.

## Assistant de rédaction

Bouton « Optimiser le contenu » ([côté serveur](src/modules/assistant), [à l'écran](src/components/content/assistant)). Il propose, la personne compare,
modifie, accepte ou refuse, champ par champ. Rien n'est enregistré ni publié sans elle.

- **Sans clé, tout le reste fonctionne** : l'assistant dit simplement qu'il n'est pas configuré.
- La clé reste sur le serveur. Fournisseur, modèle et limite par jour sont dans l'environnement (`ASSISTANT_*`).
- Le texte à reformuler est traité comme une donnée, jamais comme une consigne.
- La réponse doit suivre un format vérifié. Un chiffre, un lieu, une certification ou une promesse que vos textes ne
  contiennent pas est signalé et ne peut pas être accepté sans être relu.
- Demandes, messages, avis et comptes ne sont jamais envoyés à un fournisseur. Une photo part seulement si la personne la
  choisit : réduite à 1 024 px, sans date ni lieu de prise de vue.
- Aucun appel pendant la visite d'un touriste. 10 demandes par minute et par personne, 40 appels par jour au total
  (`ASSISTANT_DAILY_LIMIT`). Seuls le nombre d'appels et leur taille sont gardés (table `AssistantUsage`).

Ce qui ne demande pas d'intelligence artificielle est fait par le code : adresse des pages, langues, plan du site,
données structurées, champs manquants, liens cassés et liens à ajouter
([page-links.ts](src/components/content/page-links.ts)).

## Demandes, WhatsApp et messages

Le formulaire du site crée une demande (`Booking`), ou un message (`ContactMessage`) quand aucun voyage n'est
choisi ou que la date n'est pas encore fixée. La langue du visiteur est gardée pour lui répondre dans la sienne.

Dans Réservations : répondre sur WhatsApp ou par email avec un texte prêt dans la langue du voyageur (rien ne part
tout seul), confirmer, annuler, remettre en attente, noter, ajouter une réservation prise par téléphone, exporter
(CSV pour Excel), supprimer (menu « … », quand un voyageur le demande, comme le promet la page Confidentialité). Les
filtres et les fenêtres ouvertes sont dans l'adresse ([src/hooks/use-address.ts](src/hooks/use-address.ts)). Le menu
et l'onglet montrent les demandes et messages en attente, relus chaque minute (`GET /api/admin/bookings/waiting`).

Un clic sur WhatsApp n'est jamais compté comme une réservation. Le numéro vient des paramètres du site, jamais du
code ; s'il y en a deux, le visiteur choisit.

`teamNote` (note sur une demande) et `answeredAt` (message traité) sont réservés à l'équipe : aucune API publique
ne les rend.

## Avis

Le dashboard crée un lien personnel, `/review/…`, valable une fois et pendant 60 jours. Le voyageur écrit sans
compte. L'équipe publie ou refuse avec une raison, et la note n'en est jamais une. Elle ne modifie pas les mots du
voyageur. Le même lien permet ensuite de demander le retrait : l'avis est caché aussitôt. Un avis reçu autrement
(email, papier) se saisit dans le dashboard et garde cette origine (`origin`).

Un avis refusé ou retiré garde `status = PENDING`, pour que la version précédente du site, si on y revient, ne le
publie pas. Son état se lit donc avec `reviewState()`
([testimonial.rules.ts](src/modules/testimonials/testimonial.rules.ts)), jamais avec `status` seul.

Le lien est signé avec une clé tirée de `JWT_SECRET`
([signed-link.ts](src/lib/signed-link.ts)) : changer ce secret annule les liens déjà envoyés.

Les avis de Google ou de Tripadvisor ne sont pas copiés : le site renvoie vers les profils officiels saisis dans
les paramètres.

## Statistiques

Elles sont faites par le site lui-même ([src/modules/analytics](src/modules/analytics)), sans cookie ni service
extérieur : `view_experience`, `view_destination`, `view_travel_guide`, `click_whatsapp`, `begin_booking`,
`submit_booking`.

- Pour ne pas compter deux fois une visite, un code du jour est calculé avec un sel aléatoire. Le sel et les codes
  sont effacés le lendemain et ne sont pas dans les sauvegardes.
- Le pays est estimé avec le fuseau horaire du navigateur et n'est montré qu'à partir de 10 visites.
- « Do Not Track », « Global Privacy Control » et le refus proposé sur `/privacy` sont respectés.
- Les totaux sont gardés 25 mois. Avant la première visite, l'écran dit qu'il n'y a encore rien.

Si l'une de ces règles change, la page `/privacy` ([privacy.ts](src/components/site/i18n/privacy.ts)) change avec elle.

## Le dashboard

| Rôle | Accès |
|---|---|
| `ADMIN` | Tout |
| `EDITOR` | Guides, destinations, demandes, messages, avis, statistiques ; lecture des expériences |
| `USER` | Rien |

- **Session** : un cookie `HttpOnly` de l'adresse du dashboard, envoyé en https seulement (sauf en local, où Safari le
  refuserait). Chaque route vérifie le compte et son rôle dans la base (`adminHandler`) : un compte supprimé ou un mot de
  passe changé ferme ses sessions aussitôt.
- **Données** : RTK Query seulement (`src/store/api`). Une mutation invalide les listes qu'elle touche.
- **Formulaires** : `useState`, sans bibliothèque ([use-form-session.ts](src/hooks/use-form-session.ts)). Un
  enregistrement garde la page ouverte, et partir avec des changements pose la question. Ce qui vient d'être tapé, et
  rien d'autre, est copié dans le navigateur, sans les photos : chaque onglet a sa copie.
- **Une fiche ouverte à deux endroits** : le formulaire d'une expérience, d'une destination ou d'un guide envoie la date
  de la version qu'il a ouverte ([version.ts](src/modules/shared/version.ts)). Si elle a changé entre-temps, l'API
  répond 409 `CHANGED` et n'écrit rien. Un bouton charge alors la nouvelle version, avec ce que la personne avait tapé.
- **Listes** : l'API rend toute la collection, la recherche et la pagination se font à l'écran. Cela convient à
  quelques milliers de lignes.
- **Textes** : `src/i18n/locales/{fr,en}`. Une clé absente d'un côté arrête la construction. Les mots techniques
  (slug, meta, canonical…) n'apparaissent jamais à l'écran.
- **Interface** : couleurs et tailles dans [globals.css](src/app/globals.css), ordre des couches flottantes dans
  [layers.ts](src/components/ui/layers.ts).

## Sécurité

- Une route sous `api/admin/` s'écrit `adminHandler(TEAM | ["ADMIN"] | EVERY_ROLE, …)`. Un test échoue s'il en
  manque une.
- Une modification doit venir du dashboard (en-tête `Origin`), même avec un cookie valable.
- Les photos envoyées sont décodées puis réécrites, sans leurs données cachées (position GPS, appareil), hors du
  dossier `public/`.
- Le HTML de l'éditeur est nettoyé à l'enregistrement ([clean-html.ts](src/lib/clean-html.ts)).
- Les formulaires publics vérifient l'origine, un champ piège et le nombre d'envois par adresse IP
  ([public-form.ts](src/lib/public-form.ts)). Ce compteur est en mémoire : il convient à un seul conteneur.
- La Content-Security-Policy ([security-headers.ts](src/lib/security-headers.ts)) limite les adresses que le
  navigateur peut appeler. Un nouveau service se branche côté serveur, ou s'ajoute là.
- Une requête de plus de 10 Mo est refusée (413) : le dashboard réduit les photos avant de les envoyer.

## Services externes

Tous sont facultatifs, sauf le fond de carte. Une panne de l'un d'eux n'empêche ni de publier, ni de réserver.

| Service | Usage | À respecter |
|---|---|---|
| [OpenFreeMap](https://openfreemap.org/) | Fond de carte | Gratuit, sans clé ni garantie de disponibilité. Autre fournisseur : `NEXT_PUBLIC_MAP_STYLE_URL` |
| [Sentinel-2 cloudless 2016](https://s2maps.eu) (EOX) | Vue satellite | CC BY 4.0, garder la mention. Les éditions 2018 et suivantes interdisent l'usage commercial |
| [Photon](https://photon.komoot.io) (Komoot) | Recherche de lieux pendant la frappe, dans le dashboard | Serveur public prévu pour un usage occasionnel. Autre serveur ou arrêt : `PHOTON_URL` |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) (OpenStreetMap) | Bouton « Chercher plus largement » | **Lire sa politique avant tout changement** : une requête par seconde pour toute l'application, jamais pendant la frappe. Autre serveur ou arrêt : `GEOCODER_URL` |
| [openrouteservice](https://openrouteservice.org) ou [Valhalla](https://valhalla.github.io/valhalla/) | Chemins entre les lieux, dans le dashboard | Sans réglage : le serveur public Valhalla de [FOSSGIS](https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/), dix requêtes par minute pour toute l'application. Autre service ou arrêt (`off`) : `ROUTING_*` |
| Anthropic, OpenAI, Gemini, Mistral ou un serveur compatible | Assistant de rédaction | Éteint par défaut (`ASSISTANT_*`), facturé par le fournisseur |
| OpenStreetMap | Données des cartes et des lieux | Licence ODbL : garder « © OpenStreetMap » |

## Vérifier un changement

```bash
npm run lint
npx next typegen && npx tsc --noEmit
npm test
npm run build
```

`npm test` vérifie les règles et les calculs, sans base ni serveur. Avec l'application démarrée en local
(`npm run dev`), le parcours complet, d'un brouillon à la demande d'un voyageur, par les vraies API :

```bash
npm run test:scenario
```

Ce test refuse toute adresse qui n'est pas locale et efface ce qu'il a créé.

Après un changement du schéma, vérifiez la migration sur MariaDB 10.11 **et** sur MySQL : ils n'acceptent pas les
mêmes écritures, et la production est sur MariaDB.

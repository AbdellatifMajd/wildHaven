# Bilan cartographique

Une carte par expérience, dans `import/maps/<slug>.json`. Toutes sont importées **masquées** et
« À relire » : rien n'apparaît sur le site tant qu'un administrateur ne l'a pas décidé
(étape « Le parcours » du formulaire). Les visiteurs ne voient que les lieux et tracés vérifiés ;
tant qu'il en manque un, la carte porte la mention « Itinéraire indicatif ».

## Méthode

- **Lieux** : recherche dans OpenStreetMap et Wikidata à partir des programmes du catalogue. Un
  lieu est « vérifié » quand le nom, la vallée et l'altitude annoncée concordent. Il reste sans
  position quand rien de fiable n'a été trouvé.
- **Tracés** : calculés sur les sentiers (Valhalla) ou les routes (OSRM) d'OpenStreetMap, puis
  contrôlés : longueur du dessin comparée à la longueur annoncée, aucun segment droit de plus
  de 2 km, extrémités sur les étapes. Un tracé piéton qui emprunte la route est écarté.
- **Jamais de ligne droite** entre deux lieux : sans tracé fiable, rien n'est dessiné.
- « Vérifié » veut dire « recoupé avec des sources publiques », pas « relevé sur le terrain ».
  Le guide doit relire chaque carte avant de l'afficher.
- **Chiffres affichés** : la distance des seuls tracés vérifiés, et les altitudes du catalogue
  ou de la fiche client. Aucune durée, aucun dénivelé ni aucune difficulté n'a été calculé.

## Sources et licences

| Source | Usage | Licence |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Lieux, sentiers et routes | ODbL : mention « © OpenStreetMap » affichée sous chaque carte et sur la carte |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) | Mosquée de Tin Mal | CC0 |
| [Valhalla](https://valhalla.openstreetmap.de/) (FOSSGIS), [OSRM](https://project-osrm.org/) | Calcul des itinéraires sur les données OpenStreetMap | Résultats dérivés d'OpenStreetMap (ODbL) |

Consultées le 22 décembre 2026. Aucune trace n'a été copiée depuis un site de randonnée.

## Résumé

| Expérience | Lieux vérifiés | Tracés vérifiés | Carte |
|---|---|---|---|
| Ascension du mont Toubkal (2 jours) | 7 / 7 | 6 / 6 | Complète |
| Randonnée à Ouirgane (2 jours) | 4 / 4 | 2 / 3 | Partielle |
| Vallées de l'Atlas (3 jours) | 4 / 5 | 0 / 4 | Points seuls |
| Découverte des villages du Toubkal (3 jours) | 5 / 6 | 2 / 5 | Partielle |
| Trek à Ouirgane (4 jours) | 5 / 9 | 3 / 8 | Partielle |
| Trek du mont Toubkal (4 jours) | 11 / 11 | 6 / 10 | Partielle |
| Randonnée dans la vallée d'Amizmiz (6 jours) | 5 / 14 | 0 / 13 | Points seuls |
| Trek dans le Haut Atlas marocain (7 jours) | 14 / 14 | 8 / 13 | Partielle |
| Bien-être dans l'Atlas marocain (8 jours) | 8 / 9 | 0 / 8 | Points seuls |
| Jbel Tasghimout (nouvelle excursion) | 5 / 5 | 2 / 4 | Partielle |
| Balade à cheval à Ouirgane (nouvelle excursion) | 2 / 3 | 0 / 2 | Points seuls |

« Tracés vérifiés » compte les liaisons entre deux étapes. Le catalogue traité est celui des
migrations de `main` (9 treks) plus les deux nouvelles excursions. Une expérience créée depuis
dans la base de production n'a pas de carte : elle se dessine dans l'éditeur, ou s'ajoute ici
sous la forme d'un fichier `maps/<slug>.json` avant de relancer l'import.

## Détail par expérience

### Ascension du mont Toubkal (2 jours)

`hiking-ascent-mount-toubkal`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |
| 2 | 1 | Aremd | 31.12587, -7.91706 | vérifié | [OSM node 3078936779](https://www.openstreetmap.org/node/3078936779) |
| 3 | 1 | Sidi Chamharouch | 31.09792, -7.91236 | vérifié | [OSM node 748369069](https://www.openstreetmap.org/node/748369069) |
| 4 | 1 | Neltner refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 5 | 2 | Summit of Toubkal | 31.05983, -7.91494 | vérifié | [OSM node 87828608](https://www.openstreetmap.org/node/87828608) |
| 6 | 2 | Neltner refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 7 | 2 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |

Tracés vérifiés : 1 → 2 (marche, 1,7 km) ; 2 → 3 (marche, 3,9 km) ; 3 → 4 (marche, 5,6 km) ; 4 → 5 (marche, 3,4 km) ; 5 → 6 (marche, 3,4 km) ; 6 → 7 (marche, 11,2 km).

- Seule carte complète : tous les lieux et tous les tracés sont vérifiés.
- Altitude du refuge : 3 210 m sur cette fiche, 3 206 m sur le « Trek du mont Toubkal », 3 207 m dans OpenStreetMap. Une seule valeur est à retenir.

### Randonnée à Ouirgane (2 jours)

`ouirgane-hiking`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Tassa Ouirgane | 31.16453, -8.03661 | vérifié | [OSM node 11190881371](https://www.openstreetmap.org/node/11190881371) |
| 2 | 1 | Tizi Oussem | 31.11855, -7.97360 | vérifié | [OSM node 11190881368](https://www.openstreetmap.org/node/11190881368) |
| 3 | 2 | Tizi Mzik pass | 31.12367, -7.95111 | vérifié | [OSM node 1827523098](https://www.openstreetmap.org/node/1827523098) |
| 4 | 2 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |

Tracés vérifiés : 2 → 3 (marche, 3,8 km) ; 3 → 4 (marche, 4,9 km).

- Tassa Ouirgane → Tizi Oussem : le calcul suit la route, pas un sentier. Il faut le GPX du guide.

### Vallées de l'Atlas (3 jours)

`atlas-mountains-valley`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Ouirgane | 31.17573, -8.07890 | vérifié | [OSM node 2212191257](https://www.openstreetmap.org/node/2212191257) |
| 2 | 1 | Tighfist | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 3 | 2 | Tizi Oussem | 31.11855, -7.97360 | vérifié | [OSM node 11190881368](https://www.openstreetmap.org/node/11190881368) |
| 4 | 3 | Tizi n Tacht pass | 31.16982, -7.97296 | vérifié | [OSM node 748370897](https://www.openstreetmap.org/node/748370897) |
| 5 | 3 | Imi Oughlad | 31.20080, -7.95737 | vérifié | [OSM node 6208702034](https://www.openstreetmap.org/node/6208702034) |

Aucun tracé vérifié.

- Tighfist : lieu introuvable, coordonnées à demander.
- Tizi Oussem → Tizi n Tacht → Imi Oughlad : le calcul suit la route. Il faut le GPX du guide.

### Découverte des villages du Toubkal (3 jours)

`discover-villages-of-toubkal`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Imin Oughlad | 31.20080, -7.95737 | vérifié | [OSM node 6208702034](https://www.openstreetmap.org/node/6208702034) |
| 2 | 1 | Tizi n Tacht pass | 31.16982, -7.97296 | vérifié | [OSM node 748370897](https://www.openstreetmap.org/node/748370897) |
| 3 | 1 | Village in the Azzaden valley | — | à confirmer | Village non nommé dans le programme : nom et coordonnées à demander au guide |
| 4 | 2 | Tizi Mzik pass | 31.12367, -7.95111 | vérifié | [OSM node 1827523098](https://www.openstreetmap.org/node/1827523098) |
| 5 | 2 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |
| 6 | 3 | Shrine of Sidi Chamharouch | 31.09792, -7.91236 | vérifié | [OSM node 748369069](https://www.openstreetmap.org/node/748369069) |

Tracés vérifiés : 4 → 5 (marche, 4,9 km) ; 5 → 6 (marche, 5,5 km).

- Le village de la nuit dans la vallée de l'Azzaden n'est pas nommé dans le programme.
- Imi Oughlad → Tizi n Tacht : le calcul suit la route. Il faut le GPX du guide.

### Trek à Ouirgane (4 jours)

`ouirgane-trekking`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Ouirgane | 31.17573, -8.07890 | vérifié | [OSM node 2212191257](https://www.openstreetmap.org/node/2212191257) |
| 2 | 1 | Assif Izagzaoun | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 3 | 2 | Mount Assaka | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 4 | 2 | Tizgui valley | — | à confirmer | Candidat non retenu : « Tisgui » (OSM node 667305334, 31.07251, -8.04154, environ 1 856 m). À confirmer par le guide |
| 5 | 3 | Tougdalt pass | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 6 | 3 | Tizi Oussem | 31.11855, -7.97360 | vérifié | [OSM node 11190881368](https://www.openstreetmap.org/node/11190881368) |
| 7 | 4 | Tamsoult waterfalls | 31.08715, -7.96717 | vérifié | [OSM node 9294613722](https://www.openstreetmap.org/node/9294613722) ; cascade nommée « Ighouliden », correspondance avec « Tamsoult » à confirmer par le guide |
| 8 | 4 | Tizi Mzik pass | 31.12367, -7.95111 | vérifié | [OSM node 1827523098](https://www.openstreetmap.org/node/1827523098) |
| 9 | 4 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |

Tracés vérifiés : 6 → 7 (marche, 4,3 km) ; 7 → 8 (marche, 5,8 km) ; 8 → 9 (marche, 4,9 km).

- Assif Izagzaoun, Mount Assaka et le col de Tougdalt sont introuvables.
- Vallée de Tizgui : « Tisgui » est un candidat probable (environ 1 856 m pour 1 900 m annoncés), non retenu sans confirmation.
- Cascades de Tamsoult : OpenStreetMap nomme la cascade « Ighouliden ». Confirmer que c'est la même.

### Trek du mont Toubkal (4 jours)

`mount-toubkal-trek`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |
| 2 | 1 | Sidi Chamharouch | 31.09792, -7.91236 | vérifié | [OSM node 748369069](https://www.openstreetmap.org/node/748369069) |
| 3 | 1 | Toubkal refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 4 | 2 | Tizi n Ouagane pass | 31.04175, -7.93715 | vérifié | [OSM node 1074924833](https://www.openstreetmap.org/node/1074924833) |
| 5 | 2 | Timesguida | 31.03649, -7.94713 | vérifié | [OSM node 1074922700](https://www.openstreetmap.org/node/1074922700) |
| 6 | 2 | Ras | 31.04154, -7.94580 | vérifié | [OSM node 4747221420](https://www.openstreetmap.org/node/4747221420) |
| 7 | 2 | Toubkal refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 8 | 3 | Summit of Toubkal | 31.05983, -7.91494 | vérifié | [OSM node 87828608](https://www.openstreetmap.org/node/87828608) |
| 9 | 3 | Toubkal refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 10 | 4 | Sidi Chamharouch | 31.09792, -7.91236 | vérifié | [OSM node 748369069](https://www.openstreetmap.org/node/748369069) |
| 11 | 4 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |

Tracés vérifiés : 1 → 2 (marche, 5,5 km) ; 2 → 3 (marche, 5,6 km) ; 7 → 8 (marche, 3,4 km) ; 8 → 9 (marche, 3,4 km) ; 9 → 10 (marche, 5,6 km) ; 10 → 11 (marche, 5,5 km).

- Jour 2 (Ouagane, Timesguida, Ras) : les sommets et le col sont situés, l'itinéraire entre eux est hors sentier. Il faut le GPX du guide.

### Randonnée dans la vallée d'Amizmiz (6 jours)

`hiking-in-amizmiz-valley`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Amghrasse | 31.21045, -8.18276 | vérifié | [OSM node 2212183622](https://www.openstreetmap.org/node/2212183622) |
| 2 | 1 | Tizgui | — | à confirmer | Deux homonymes proches dans OpenStreetMap (nodes 11188784003 et 11188784012) : à départager avec le guide |
| 3 | 1 | Ait Tirghit | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 4 | 2 | Tizi n Agourant pass | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 5 | 2 | Aguerda | 31.13112, -8.18207 | à confirmer | [OSM node 11188805390](https://www.openstreetmap.org/node/11188805390) ; correspondance avec « Aguerda » à confirmer |
| 6 | 2 | Tizi Mlil | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 7 | 3 | Semghort | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 8 | 3 | Tizi n Oussoul | 31.08659, -8.27174 | vérifié | [OSM node 11189130028](https://www.openstreetmap.org/node/11189130028) |
| 9 | 4 | Tizi n Fourna pass | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 10 | 4 | Tnirte | 31.10481, -8.31834 | vérifié | [OSM node 2991316750](https://www.openstreetmap.org/node/2991316750) |
| 11 | 4 | Imin Tala | 31.12967, -8.26737 | vérifié | [OSM node 2441865736](https://www.openstreetmap.org/node/2441865736) |
| 12 | 5 | Ait Hamd | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 13 | 5 | Ait Zitoun | — | à confirmer | Seul homonyme trouvé, dans une autre région : coordonnées à demander au guide |
| 14 | 6 | Tachbibte | 31.26051, -8.20208 | vérifié | [OSM node 11188805369](https://www.openstreetmap.org/node/11188805369) |

Aucun tracé vérifié.

- La fiche la moins documentée : 9 lieux sur 14 à demander au guide, aucun tracé.
- Tizgui a deux homonymes proches (nodes 11188784003 et 11188784012) ; « Aguerd » est peut-être Aguerda ; le seul Ait Zitoun trouvé est dans une autre région.

### Trek dans le Haut Atlas marocain (7 jours)

`trek-morocco-high-atlas`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |
| 2 | 1 | Tizi n Tamatert pass | 31.14821, -7.88878 | vérifié | [OSM node 748370015](https://www.openstreetmap.org/node/748370015) |
| 3 | 1 | Ouaneskra | 31.15487, -7.85684 | vérifié | [OSM node 2447889354](https://www.openstreetmap.org/node/2447889354) |
| 4 | 1 | Tacheddirt | 31.15589, -7.84377 | vérifié | [OSM node 2447889567](https://www.openstreetmap.org/node/2447889567) |
| 5 | 2 | Tizi n Likemt pass | 31.13092, -7.82704 | vérifié | [OSM node 3097304970](https://www.openstreetmap.org/node/3097304970) |
| 6 | 2 | Azib Likemt | 31.11187, -7.81260 | vérifié | [OSM node 8255041701](https://www.openstreetmap.org/node/8255041701) |
| 7 | 3 | Tizi n Ououraine pass | 31.06001, -7.81217 | vérifié | [OSM node 3097302946](https://www.openstreetmap.org/node/3097302946) |
| 8 | 3 | Amsouzert | 31.01563, -7.83254 | vérifié | [OSM node 1076700530](https://www.openstreetmap.org/node/1076700530) |
| 9 | 4 | Lake Ifni | 31.03064, -7.88366 | vérifié | [OSM way 37086646](https://www.openstreetmap.org/way/37086646) |
| 10 | 5 | Tizi n Ouanoums pass | 31.05038, -7.93190 | vérifié | [OSM node 4538327036](https://www.openstreetmap.org/node/4538327036) |
| 11 | 5 | Toubkal refuge | 31.06373, -7.93789 | vérifié | [OSM way 1190236696](https://www.openstreetmap.org/way/1190236696) |
| 12 | 6 | Summit of Toubkal | 31.05983, -7.91494 | vérifié | [OSM node 87828608](https://www.openstreetmap.org/node/87828608) |
| 13 | 6 | Sidi Chamharouch | 31.09792, -7.91236 | vérifié | [OSM node 748369069](https://www.openstreetmap.org/node/748369069) |
| 14 | 6 | Imlil | 31.13682, -7.92076 | vérifié | [OSM node 87828616](https://www.openstreetmap.org/node/87828616) |

Tracés vérifiés : 4 → 5 (marche, 8,4 km) ; 5 → 6 (marche, 4,4 km) ; 6 → 7 (marche, 7,9 km) ; 7 → 8 (marche, 8,3 km) ; 8 → 9 (marche, 9,0 km) ; 11 → 12 (marche, 3,4 km) ; 12 → 13 (marche, 9,0 km) ; 13 → 14 (marche, 5,5 km).

- Jour 1 (Tizi n Tamatert, Ouaneskra, Tacheddirt) : le calcul suit la route.
- Jour 5 : le sentier entre le lac d'Ifni et le Tizi n Ouanoums n'est pas relié dans OpenStreetMap.

### Bien-être dans l'Atlas marocain (8 jours)

`atlas-morocco-well-being`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Marrakech airport | 31.60587, -8.03246 | vérifié | [OSM way 126453866](https://www.openstreetmap.org/way/126453866) |
| 2 | 2 | Ouirgane | 31.17573, -8.07890 | vérifié | [OSM node 2212191257](https://www.openstreetmap.org/node/2212191257) |
| 3 | 3 | Marigha salt mines | — | à confirmer | Lieu non trouvé dans OpenStreetMap ni Wikidata : coordonnées à demander au guide |
| 4 | 4 | Tassa Ouirgane valley | 31.16453, -8.03661 | vérifié | [OSM node 11190881371](https://www.openstreetmap.org/node/11190881371) |
| 5 | 5 | Talat n Yakoub | 30.99331, -8.18929 | vérifié | [OSM relation 7125789](https://www.openstreetmap.org/relation/7125789) ; point de la kasbah de Talat n'Yacoub |
| 6 | 5 | Tin Mal mosque | 30.98485, -8.22834 | vérifié | [Wikidata Q12192954](https://www.wikidata.org/wiki/Q12192954) |
| 7 | 6 | Tizi n Tacht pass | 31.16982, -7.97296 | vérifié | [OSM node 748370897](https://www.openstreetmap.org/node/748370897) |
| 8 | 7 | Asni | 31.24964, -7.98000 | vérifié | [OSM node 1544827304](https://www.openstreetmap.org/node/1544827304) |
| 9 | 8 | Marrakech airport | 31.60587, -8.03246 | vérifié | [OSM way 126453866](https://www.openstreetmap.org/way/126453866) |

Aucun tracé vérifié.

- Mines de sel de Marigha : lieu introuvable, coordonnées à demander.
- Séjour en étoile autour d'Ouirgane : aucun trajet n'est décrit assez précisément pour être tracé.
- Mosquée de Tin Mal : endommagée par le séisme de 2023, accès à confirmer (point déjà signalé dans README-DASHBOARD.md).

### Jbel Tasghimout (nouvelle excursion)

`jbel-tasghimout-summit-hiking-adventure`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Marigha | 31.18589, -8.03348 | vérifié | [OSM node 5456943834](https://www.openstreetmap.org/node/5456943834) |
| 2 | 1 | Tizi Oussem | 31.11855, -7.97360 | vérifié | [OSM node 11190881368](https://www.openstreetmap.org/node/11190881368) |
| 3 | 1 | Summit of Jbel Tasghimout | 31.12711, -7.95401 | vérifié | [OSM node 10951317132](https://www.openstreetmap.org/node/10951317132) ; nommé « Tassgimout », altitude recoupée (SRTM30 2 659 m, publications 2 600 à 2 700 m) |
| 4 | 1 | Tizi Oussem | 31.11855, -7.97360 | vérifié | [OSM node 11190881368](https://www.openstreetmap.org/node/11190881368) |
| 5 | 1 | Marigha | 31.18589, -8.03348 | vérifié | [OSM node 5456943834](https://www.openstreetmap.org/node/5456943834) |

Tracés vérifiés : 1 → 2 (voiture, 20,1 km) ; 4 → 5 (voiture, 20,1 km).

- **Sommet vérifié** : « Tassgimout » dans OpenStreetMap, 31.12711, -7.95401, juste au-dessus du Tizi n'Mzik. Modèle SRTM30 : 2 659 m ; publications : 2 600 à 2 700 m. « Environ 2 660 m » est donc cohérent.
- Deux homonymes écartés : un Tasghimout de 2 802 m (30.9136, -8.5746) et le village de Tasghimote (31.024, -8.112).
- **Montée à pied non vérifiée** : un tracé par le Tizi n'Mzik (4,4 km) est proposé dans l'éditeur, masqué au public. Le texte fourni ne nomme pas le col. Le guide valide ce tracé ou fournit son GPX.
- Point de rendez-vous exact à Marigha : à préciser (la carte montre le centre du village).

### Balade à cheval à Ouirgane (nouvelle excursion)

`horse-riding-ouirgane-high-atlas`

| N° | Jour | Lieu | Latitude, longitude | État | Source ou motif |
|---|---|---|---|---|---|
| 1 | 1 | Ouirgane: meeting point | 31.17573, -8.07890 | vérifié | [OSM node 2212191257](https://www.openstreetmap.org/node/2212191257) ; centre du village, lieu exact du rendez-vous à confirmer |
| 2 | 1 | Villages, olive groves and orchards | — | à confirmer | Parcours variable selon la formule : aucun tracé fourni par le client, aucune boucle inventée |
| 3 | 1 | Back at the starting point | 31.17573, -8.07890 | vérifié | [OSM node 2212191257](https://www.openstreetmap.org/node/2212191257) |

Aucun tracé vérifié.

- Seul le départ, qui est aussi l'arrivée, est montré. Aucune boucle n'est inventée pour les formules de 1 h, 2 h ou une demi-journée.
- Point de rendez-vous exact à Ouirgane : à préciser (la carte montre le centre du village).

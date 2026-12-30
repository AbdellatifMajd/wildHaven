-- Where each trip ends and its strong points: two fields of the new trip page, taken from the plan that
-- the page already shows, in the three languages. A trip where one of them is already written is left as it is.
-- The plan of two treks does not say where they end: nothing is written for them. The hike to Jbel Tasghimout
-- already has a section of its own about its strong points.

UPDATE `Experience` SET
  `endPoint` = 'Imlil, then drive back to Marrakech',
  `highlights` = 'Summit of Toubkal, 4,167 m\nWalk up via Aremd and Sidi Chamharouch\nNight at the refuge',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imlil, puis retour en voiture à Marrakech',
    '$.fr.highlights', 'Sommet du Toubkal, 4 167 m\nMontée par Aremd et Sidi Chamharouch\nNuit au refuge',
    '$.es.endPoint', 'Imlil, con regreso en coche a Marrakech',
    '$.es.highlights', 'Cumbre del Toubkal, 4167 m\nSubida por Aremd y Sidi Chamharouch\nNoche en el refugio'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'hiking-ascent-mount-toubkal' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Imlil, then drive back to your accommodation',
  `highlights` = 'The quiet Azzaden valley and the Ighouliden waterfalls\nNight in Tizi Oussem, 1,900 m, in a Berber house or a gite\nTizi Mzik pass, then down to Imlil',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imlil, puis retour en voiture à votre hébergement',
    '$.fr.highlights', 'La paisible vallée d''Azzaden et les cascades d''Ighouliden\nNuit à Tizi Oussem, 1 900 m, dans une maison berbère ou en gîte\nCol de Tizi Mzik, puis descente vers Imlil',
    '$.es.endPoint', 'Imlil, con regreso en coche a tu alojamiento',
    '$.es.highlights', 'El tranquilo valle de Azzaden y las cascadas de Ighouliden\nNoche en Tizi Oussem, 1900 m, en una casa bereber o un albergue\nPuerto de Tizi Mzik y bajada a Imlil'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'ouirgane-hiking' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Imi Oughlad, then drive back to Marrakech',
  `highlights` = 'Night with a local family in Tighfist\nVillages and irrigation channels of the Ouirgane valley\nTizi n Tacht pass',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imi Oughlad, puis retour en voiture à Marrakech',
    '$.fr.highlights', 'Nuit chez l''habitant à Tighfist\nVillages et canaux d''irrigation de la vallée d''Ouirgane\nCol de Tizi n Tacht',
    '$.es.endPoint', 'Imi Oughlad, con regreso en coche a Marrakech',
    '$.es.highlights', 'Noche con una familia local en Tighfist\nPueblos y canales de riego del valle de Ouirgane\nPuerto de Tizi n Tacht'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'atlas-mountains-valley' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `highlights` = 'View over the Azzaden valley from the Tizi n Tacht pass, 2,000 m\nView of the summit of Toubkal from the Tizi Mzik pass\nWalk up to the shrine of Sidi Chamharouch',
  `translations` = JSON_SET(`translations`,
    '$.fr.highlights', 'Vue sur la vallée d''Azzaden depuis le col de Tizi n Tacht, 2 000 m\nVue sur le sommet du Toubkal depuis le col de Tizi Mzik\nMontée au sanctuaire de Sidi Chamharouch',
    '$.es.highlights', 'Vistas al valle de Azzaden desde el puerto de Tizi n Tacht, 2000 m\nVistas a la cumbre del Toubkal desde el puerto de Tizi Mzik\nSubida al santuario de Sidi Chamharouch'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'discover-villages-of-toubkal' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Imlil, then drive back to your accommodation',
  `highlights` = 'Mount Assaka, 2,200 m, and the Tougdalt pass, 2,800 m\nLunch at the Tamsoult waterfalls\nNights with a local family, in a village house and in a gite',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imlil, puis retour en voiture à votre hébergement',
    '$.fr.highlights', 'Mont Assaka, 2 200 m, et col de Tougdalt, 2 800 m\nDéjeuner aux cascades de Tamsoult\nNuits chez l''habitant, dans une maison de village et en gîte',
    '$.es.endPoint', 'Imlil, con regreso en coche a tu alojamiento',
    '$.es.highlights', 'Monte Assaka, 2200 m, y puerto de Tougdalt, 2800 m\nAlmuerzo en las cascadas de Tamsoult\nNoches con una familia local, en una casa de pueblo y en un albergue'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'ouirgane-trekking' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Imlil, then drive back to Marrakech',
  `highlights` = 'Training day on Timesguida, 4,088 m, and Ras, 4,083 m\nSummit of Toubkal, 4,167 m\nThree nights at the refuge',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imlil, puis retour en voiture à Marrakech',
    '$.fr.highlights', 'Journée d''entraînement sur le Timesguida, 4 088 m, et le Ras, 4 083 m\nSommet du Toubkal, 4 167 m\nTrois nuits au refuge',
    '$.es.endPoint', 'Imlil, con regreso en coche a Marrakech',
    '$.es.highlights', 'Día de entrenamiento en el Timesguida, 4088 m, y el Ras, 4083 m\nCumbre del Toubkal, 4167 m\nTres noches en el refugio'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'mount-toubkal-trek' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `highlights` = 'Views of Toubkal and Jebel Erdouz from Tizi n Agourant\nNights with families and in village cottages\nVillages along the Amizmiz river',
  `translations` = JSON_SET(`translations`,
    '$.fr.highlights', 'Vue sur le Toubkal et le Jebel Erdouz depuis le Tizi n Agourant\nNuits chez l''habitant et dans des gîtes de village\nVillages le long de la rivière d''Amizmiz',
    '$.es.highlights', 'Vistas al Toubkal y al Jebel Erdouz desde el Tizi n Agourant\nNoches con familias y en casas rurales\nPueblos a lo largo del río Amizmiz'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'hiking-in-amizmiz-valley' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Imlil, then back to your accommodation or the airport',
  `highlights` = 'Camp by Lake Ifni, the only lake in the massif\nSummit of Toubkal\nHigh passes: Tizi n Likemt, Tizi n Ououraine and Tizi n Ouanoums',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Imlil, puis retour à votre hébergement ou à l''aéroport',
    '$.fr.highlights', 'Camp au bord du lac d''Ifni, le seul lac du massif\nSommet du Toubkal\nDe hauts cols : Tizi n Likemt, Tizi n Ououraine et Tizi n Ouanoums',
    '$.es.endPoint', 'Imlil, con regreso a tu alojamiento o al aeropuerto',
    '$.es.highlights', 'Campamento junto al lago Ifni, el único lago del macizo\nCumbre del Toubkal\nAltos puertos: Tizi n Likemt, Tizi n Ououraine y Tizi n Ouanoums'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'trek-morocco-high-atlas' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Marrakech airport',
  `highlights` = 'Day walk across the salt pans of Marigha\nVillage hammams\nLunch in a family home in the Tassa Ouirgane valley',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Aéroport de Marrakech',
    '$.fr.highlights', 'Journée de marche à travers les salines de Marigha\nHammams de village\nDéjeuner dans une famille de la vallée de Tassa Ouirgane',
    '$.es.endPoint', 'Aeropuerto de Marrakech',
    '$.es.highlights', 'Un día de caminata por las salinas de Marigha\nHammams de pueblo\nAlmuerzo en una casa familiar del valle de Tassa Ouirgane'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'atlas-morocco-well-being' AND `endPoint` IS NULL AND `highlights` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Marigha',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Marigha',
    '$.es.endPoint', 'Marigha'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'jbel-tasghimout-summit-hiking-adventure' AND `endPoint` IS NULL;

UPDATE `Experience` SET
  `endPoint` = 'Ouirgane village',
  `highlights` = 'Rides of one hour, two hours or half a day\nBeginners welcome, on suitable routes\nOlive trees, apple and plum orchards',
  `translations` = JSON_SET(`translations`,
    '$.fr.endPoint', 'Village d''Ouirgane',
    '$.fr.highlights', 'Balades d''une heure, de deux heures ou d''une demi-journée\nDébutants bienvenus, sur des parcours adaptés\nOliviers, vergers de pommiers et de pruniers',
    '$.es.endPoint', 'Pueblo de Ouirgane',
    '$.es.highlights', 'Paseos de una hora, dos horas o medio día\nPrincipiantes bienvenidos, en rutas adecuadas\nOlivos, huertos de manzanos y ciruelos'),
  `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'horse-riding-ouirgane-high-atlas' AND `endPoint` IS NULL AND `highlights` IS NULL;

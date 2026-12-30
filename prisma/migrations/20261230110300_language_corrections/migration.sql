-- Mistakes of grammar and word-for-word translations in the texts of the trips, found by a reader of each language.
-- No fact, title, address or price changes. A sentence that was rewritten in the dashboard since is left as it is.

-- English
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'Walk by Aremd and Sidi Chamharouch',
  'Walk via Aremd and Sidi Chamharouch')
WHERE `itinerary` LIKE '%Walk by Aremd and Sidi Chamharouch%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'Walk by Sidi Chamharouch',
  'Walk via Sidi Chamharouch')
WHERE `itinerary` LIKE '%Walk by Sidi Chamharouch%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'Down by Sidi Chamharouch for lunch',
  'Down to Sidi Chamharouch for lunch')
WHERE `itinerary` LIKE '%Down by Sidi Chamharouch for lunch%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'four hours down by Sidi Chamharouch',
  'four hours down via Sidi Chamharouch')
WHERE `itinerary` LIKE '%four hours down by Sidi Chamharouch%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'down by Ouaneskra',
  'down via Ouaneskra')
WHERE `itinerary` LIKE '%down by Ouaneskra%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'drive by the Moulay Brahim valley',
  'drive through the Moulay Brahim valley')
WHERE `itinerary` LIKE '%drive by the Moulay Brahim valley%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'down past villages to a night at 1,800 m',
  'down past villages to spend the night at 1,800 m')
WHERE `itinerary` LIKE '%down past villages to a night at 1,800 m%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'up the river by Tizgui',
  'up the river via Tizgui')
WHERE `itinerary` LIKE '%up the river by Tizgui%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'By the Atlas foothills, Tahanaout and Asni to Ouirgane',
  'Through the Atlas foothills, Tahanaout and Asni to Ouirgane')
WHERE `itinerary` LIKE '%By the Atlas foothills, Tahanaout and Asni to Ouirgane%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'to Marrakech by Asni and its souk',
  'to Marrakech via Asni and its souk')
WHERE `itinerary` LIKE '%to Marrakech by Asni and its souk%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  '(ask whether visits are open)',
  '(ask us whether it is open to visitors)')
WHERE `itinerary` LIKE '%(ask whether visits are open)%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `itinerary` = REPLACE(`itinerary`,
  'towards Tizi Oussem, past mountain scenery, traditional Amazigh villages and winding mountain roads',
  'towards Tizi Oussem on winding mountain roads, past mountain scenery and traditional Amazigh villages')
WHERE `itinerary` LIKE '%towards Tizi Oussem, past mountain scenery, traditional Amazigh villages and winding mountain roads%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `description` = REPLACE(`description`,
  'a village of walnut and juniper forests',
  'a village among walnut and juniper forests')
WHERE `description` LIKE '%a village of walnut and juniper forests%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `description` = REPLACE(`description`,
  '1h30 from Marrakech',
  'an hour and a half from Marrakech')
WHERE `description` LIKE '%1h30 from Marrakech%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `description` = REPLACE(`description`,
  'Beginner or experienced rider, the experience can',
  'Whether you are a beginner or an experienced rider, the experience can')
WHERE `description` LIKE '%Beginner or experienced rider, the experience can%';
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'The route is chosen for the day: weather, state of the trails and riding ability.',
  'The route is chosen on the day, depending on the weather, the state of the trails and your riding ability.')
WHERE `stops` LIKE '%The route is chosen for the day: weather, state of the trails and riding ability.%';
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'The end of the trip, by car.',
  'Back by car: the end of the trip.')
WHERE `stops` LIKE '%The end of the trip, by car.%';

-- French
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'par les villages jusqu''à la nuit à 1 800 m',
  'par les villages jusqu''à l''étape du soir, à 1 800 m')
WHERE `translations` LIKE '%par les villages jusqu''à la nuit à 1 800 m%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'descente vers Imlil, où le chauffeur vous ramène',
  'descente vers Imlil, d''où le chauffeur vous ramène')
WHERE `translations` LIKE '%descente vers Imlil, où le chauffeur vous ramène%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'après la route depuis Marrakech',
  'après le trajet depuis Marrakech')
WHERE `translations` LIKE '%après la route depuis Marrakech%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'un village de forêts de noyers et de genévriers',
  'un village au milieu de forêts de noyers et de genévriers')
WHERE `translations` LIKE '%un village de forêts de noyers et de genévriers%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  '(demandez si les visites sont ouvertes)',
  '(demandez-nous si elle est ouverte aux visites)')
WHERE `translations` LIKE '%(demandez si les visites sont ouvertes)%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'Débutant ou cavalier expérimenté, l''expérience',
  'Que vous soyez débutant ou cavalier expérimenté, l''expérience')
WHERE `translations` LIKE '%Débutant ou cavalier expérimenté, l''expérience%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'points de vue pour se détendre',
  'points de vue pour nous détendre')
WHERE `translations` LIKE '%points de vue pour se détendre%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'Trois randonneurs au repos au-dessus des chaînes de montagnes',
  'Trois randonneurs de dos, assis face aux montagnes')
WHERE `translations` LIKE '%Trois randonneurs au repos au-dessus des chaînes de montagnes%';
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'La fin de la sortie, en voiture.',
  'Retour en voiture : fin de l''excursion.')
WHERE `stops` LIKE '%La fin de la sortie, en voiture.%';

-- Spanish
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'bajada entre pueblos hasta la noche, a 1800 m',
  'bajada entre pueblos hasta el alojamiento, a 1800 m')
WHERE `translations` LIKE '%bajada entre pueblos hasta la noche, a 1800 m%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'bajada a Imlil, donde el conductor te lleva de vuelta',
  'bajada a Imlil, desde donde el conductor te lleva de vuelta')
WHERE `translations` LIKE '%bajada a Imlil, donde el conductor te lleva de vuelta%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'a 1 h 30 de Marrakech, entre',
  'a una hora y media de Marrakech, entre')
WHERE `translations` LIKE '%a 1 h 30 de Marrakech, entre%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'un pueblo de bosques de nogales y enebros',
  'un pueblo entre bosques de nogales y enebros')
WHERE `translations` LIKE '%un pueblo de bosques de nogales y enebros%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  '(pregunta si las visitas están abiertas)',
  '(pregúntanos si está abierta a las visitas)')
WHERE `translations` LIKE '%(pregunta si las visitas están abiertas)%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'miradores para relajarse',
  'miradores para relajarnos')
WHERE `translations` LIKE '%miradores para relajarse%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'Tres excursionistas descansando sobre las cordilleras',
  'Tres senderistas descansando frente a las montañas')
WHERE `translations` LIKE '%Tres excursionistas descansando sobre las cordilleras%';
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'tu guía local, el equipo y los caballos',
  'tu guía local, el resto del equipo y los caballos')
WHERE `stops` LIKE '%tu guía local, el equipo y los caballos%';
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'El final de la salida, en coche.',
  'Regreso en coche y fin de la excursión.')
WHERE `stops` LIKE '%El final de la salida, en coche.%';
UPDATE `Experience` SET `updatedAt` = CURRENT_TIMESTAMP(3), `translations` = REPLACE(`translations`,
  'a la cúpula del Ifni',
  'al domo de Ifni')
WHERE `translations` LIKE '%a la cúpula del Ifni%';

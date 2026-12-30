-- The same sentence as in 20261230110300_language_corrections, also written on the map of the trip.
UPDATE `ExperienceMap` SET `updatedAt` = CURRENT_TIMESTAMP(3), `stops` = REPLACE(`stops`,
  'a la cúpula del Ifni',
  'al domo de Ifni')
WHERE `stops` LIKE '%a la cúpula del Ifni%';

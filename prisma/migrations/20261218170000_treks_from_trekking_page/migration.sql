-- Trips now come only from the "Trekking Atlas Mountains" page of
-- imlil-treks-toubkal.com (owner's decision, 2026-12-18): its 9 treks, with the
-- page's titles, order and start points, and no prices. Difficulty is shown only
-- where the page states it. The day excursions are removed.
-- Treks are updated in place (same ids), so existing bookings keep their trip.
-- Rows already moved to the new slug are left as they are.

-- Day excursions: delete them, except those with bookings, which are only unpublished.
DELETE FROM `Experience`
WHERE `type` = 'EXCURSION' AND `id` NOT IN (SELECT `experienceId` FROM `Booking`);
UPDATE `Experience` SET `published` = false, `featured` = false WHERE `type` = 'EXCURSION';

-- 1. Hiking Ascent Mount Toubkal
UPDATE `Experience` SET
    `slug` = 'hiking-ascent-mount-toubkal',
    `title` = 'Hiking Ascent Mount Toubkal',
    `type` = 'TOUR',
    `description` = 'Two days to the summit of Toubkal, 4,167 m, the highest mountain in North Africa, for walkers who are short on time. No technical climbing, but a long second day of about nine hours.',
    `days` = 2,
    `level` = 0,
    `startPoint` = 'Imlil, after pick-up at your accommodation in Marrakech',
    `itinerary` = '["Early pick-up at your accommodation in Marrakech and drive to Imlil, where mules take the luggage. Walk by Aremd and Sidi Chamharouch to the Neltner refuge at 3,210 m, with a picnic lunch on the way. Night at the refuge.", "Early start for the summit, three to four hours up. Down the same way, lunch at the refuge, then walk to Imlil and drive back to Marrakech in the late afternoon. About nine hours of walking."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, the refuge night with dinner and breakfast, 2 lunches.',
    `images` = '["/images/photos/hiking-ascent-to-mount-of-toubkal.jpg", "/images/photos/hiking-ascent-mount-toubkal-01.jpg", "/images/photos/hiking-ascent-mount-toubkal-02.jpg", "/images/photos/hiking-ascent-mount-toubkal-03.jpg", "/images/photos/hiking-ascent-mount-toubkal-04.jpg", "/images/photos/hiking-ascent-mount-toubkal-05.jpg"]',
    `imageAlt` = 'Walkers on the rocky summit ridge',
    `featured` = false,
    `sortOrder` = 10,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/hiking-ascent-to-mount-of-toubkal.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'toubkal-summit';

-- 2. Ouirgane Hiking
UPDATE `Experience` SET
    `slug` = 'ouirgane-hiking',
    `title` = 'Ouirgane Hiking',
    `type` = 'TOUR',
    `description` = 'From Ouirgane into the quiet Azzaden valley, past villages, the Ighouliden waterfalls, walnut trees and juniper forest, then on to Imlil. Five to six hours of walking a day.',
    `days` = 2,
    `level` = 0,
    `startPoint` = 'Tassa Ouirgane, after the drive from Marrakech',
    `itinerary` = '["Drive from Marrakech to Tassa Ouirgane, 1,250 m, where the muleteers wait. Into Toubkal National Park past terraced gardens and walnut trees, picnic lunch, then up to Tizi Oussem, 1,900 m. Night in a Berber house or gite.", "Up to the Tizi Mzik pass and down to Imlil, where the driver takes you back to your accommodation."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, the night on the trek, 2 lunches, 1 dinner and 1 breakfast.',
    `images` = '["/images/photos/ouirgane-hiking.jpg"]',
    `imageAlt` = 'A lake between wooded mountain slopes',
    `featured` = false,
    `sortOrder` = 20,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/ouirgane-hiking.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'ouirgane-hiking-azzaden-valley-to-imlil';

-- 3. Atlas Mountains Valley
UPDATE `Experience` SET
    `slug` = 'atlas-mountains-valley',
    `title` = 'Atlas Mountains Valley',
    `type` = 'TOUR',
    `description` = 'From the Ouirgane valley, 1h30 from Marrakech, through Berber villages and the Azzaden valley, with views of the Toubkal massif. Low trails in Toubkal National Park that can be walked all year.',
    `days` = 3,
    `level` = 0,
    `startPoint` = 'Ouirgane, after pick-up in Marrakech',
    `itinerary` = '["Pick-up in Marrakech, then a full day of walking from Ouirgane to Tighfist, 1,200 m, with a stop for lunch. Night with a local family.", "Berber breakfast with village bread and olive oil, then up the Ouirgane valley past Berber families and their irrigation channels. Night in a cottage in Tizi Oussem.", "Into a new valley and over the Tizi n Tacht pass, then down to Imi Oughlad, where the car waits to take you back to Marrakech."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, 3 lunches and 2 nights with dinner and breakfast.',
    `images` = '["/images/photos/atlas-mountains-valley-trek.jpg"]',
    `imageAlt` = 'Walkers climbing a ridge below a snowy peak',
    `featured` = false,
    `sortOrder` = 30,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/atlas-mountains-valley-trek.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'atlas-valleys-ouirgane-to-imi-oughlad';

-- 4. Discover Villages of Toubkal
UPDATE `Experience` SET
    `slug` = 'discover-villages-of-toubkal',
    `title` = 'Discover Villages of Toubkal',
    `type` = 'TOUR',
    `description` = 'Three days in the western High Atlas around the Toubkal massif, on high mountain paths through Berber villages and terraced fields.',
    `days` = 3,
    `level` = 0,
    `startPoint` = 'Imin Oughlad, after pick-up in Marrakech at 8:00',
    `itinerary` = '["Meet your guide at 8:00 and drive by the Moulay Brahim valley to Imin Oughlad, 1,500 m. Up through juniper and oak forest to the Tizi n Tacht pass, 2,000 m, with a view over the Azzaden valley. Picnic, then down past villages to a night at 1,800 m. About four hours of walking.", "Up to the Tizi Mzik pass, with a view of the summit of Toubkal, then down to a cottage in Imlil. About five hours of walking.", "Walk up to the shrine of Sidi Chamharouch, picnic under old walnut trees, then drive back to Marrakech."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, 3 lunches and 2 nights with dinner and breakfast.',
    `images` = '["/images/photos/discover-villages-of-toubkal.jpg"]',
    `imageAlt` = 'A walker on the path above a stone village',
    `featured` = false,
    `sortOrder` = 40,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/discover-villages-of-toubkal.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'discover-the-villages-of-toubkal';

-- 5. Ouirgane Trekking
UPDATE `Experience` SET
    `slug` = 'ouirgane-trekking',
    `title` = 'Ouirgane Trekking',
    `type` = 'TOUR',
    `description` = 'Four days from Ouirgane to Imlil in a quiet part of the Atlas, with wide views, Berber mud villages and Berber meals.',
    `days` = 4,
    `level` = 0,
    `startPoint` = 'Ouirgane, after pick-up at your accommodation',
    `itinerary` = '["After breakfast, the guide and the mules meet you in Ouirgane. A full day of walking with a stop for lunch, to Assif Izagzaoun, 1,900 m. Night with a local family.", "Over Mount Assaka, 2,200 m, and down to the Tizgui valley, 1,900 m. Picnic lunch. Night in a village house.", "Across the Tougdalt pass, 2,800 m, the mountain of winds, through juniper forest where you may meet nomads. Night in a gite in Tizi Oussem.", "Berber breakfast, lunch at the Tamsoult waterfalls, then the Azzaden valley and juniper forest to the Tizi Mzik pass and down to Imlil."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, all meals on the walk and 3 nights with a family or in a gite.',
    `images` = '["/images/photos/ouirgane-trekking.jpg"]',
    `imageAlt` = 'A line of walkers crossing a rocky valley',
    `featured` = false,
    `sortOrder` = 50,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/ouirgane-trekking.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'ouirgane-trekking-to-imlil';

-- 6. Mount Toubkal Trek
UPDATE `Experience` SET
    `slug` = 'mount-toubkal-trek',
    `title` = 'Mount Toubkal Trek',
    `type` = 'TOUR',
    `description` = 'Four days in the Toubkal massif, with a training day on Timesguida and Ras before the summit of Toubkal, 4,167 m. Tough at times, but no technical climbing.',
    `days` = 4,
    `level` = 0,
    `startPoint` = 'Imlil, after pick-up in Marrakech at 8:30',
    `itinerary` = '["Pick-up at 8:30 in Marrakech and drive to Imlil. Walk by Sidi Chamharouch, 2,350 m, to the refuge at 3,206 m. Four to five hours of walking.", "Training day towards the Tizi n Ouagane pass, with some rock practice, up Timesguida, 4,088 m, and Ras, 4,083 m, then back to the refuge. About six hours.", "Summit of Toubkal, 4,167 m, and back to the refuge for a late lunch. About six hours.", "Down by Sidi Chamharouch for lunch, on to Imlil, and drive back to Marrakech."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, 3 nights at the refuge with breakfast, lunch and dinner.',
    `images` = '["/images/photos/mount-toubkal-trek.jpg"]',
    `imageAlt` = 'Three walkers resting above the mountain ranges',
    `featured` = false,
    `sortOrder` = 60,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/mount-toubkal-trek.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'toubkal-and-the-4-000-m-peaks';

-- 7. Hiking in Amizmiz Valley
UPDATE `Experience` SET
    `slug` = 'hiking-in-amizmiz-valley',
    `title` = 'Hiking in Amizmiz Valley',
    `type` = 'TOUR',
    `description` = 'Six days in the Amizmiz valley, on the northern slope of the High Atlas near Marrakech: Berber village life, walnut and olive trees, and the seasons of farm work. Five to six hours of walking a day.',
    `days` = 6,
    `level` = 0,
    `startPoint` = 'Amghrasse, after pick-up in Marrakech',
    `itinerary` = '["Drive from Marrakech to Amghrasse, then walk up the river by Tizgui, through oak and juniper forest, to Ait Tirghit, 1,200 m. Night with a family.", "Over Tizi n Agourant, with views of Toubkal and Jebel Erdouz, down to Aguerda and along the river to Tizi Mlil. Night with a family. About five hours.", "A short climb to Semghort, then down into the Amizmiz valley to Tizi n Oussoul. Night in a cottage with a small traditional hammam. About five hours.", "Over Tizi n Fourna and across the green valley to Tnirte. Free afternoon, then a night in a cottage at Imin Tala. About six hours.", "Along the Amizmiz river to Ait Hamd and Ait Zitoun. Night in a cottage. About six hours.", "A last morning walk, a minibus to Tachbibte, and one hour''s drive to Marrakech."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a local mountain guide, mules for luggage and food, nights in Berber houses, 6 lunches and 5 nights with dinner and breakfast.',
    `images` = '["/images/photos/hiking-in-amizmiz-valley.jpg"]',
    `imageAlt` = 'Green terraced fields in a valley',
    `featured` = false,
    `sortOrder` = 70,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/hiking-in-amizmiz-valley.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'amizmiz-valley';

-- 8. Trek Morocco High Atlas
UPDATE `Experience` SET
    `slug` = 'trek-morocco-high-atlas',
    `title` = 'Trek Morocco High Atlas',
    `type` = 'TOUR',
    `description` = 'A family trek adapted to your level, from village houses to mountain cottages, over high passes to Lake Ifni and the summit of Toubkal. Six walking days of five to six hours, with no technical difficulty. Best from April to October.',
    `days` = 7,
    `level` = 1,
    `startPoint` = 'Imlil, after pick-up in Marrakech',
    `itinerary` = '["Drive to Imlil and meet the muleteers. Over the Tizi n Tamatert pass and down by Ouaneskra to Tacheddirt. Night in a camp by the river or in a village house.", "A steep but steady climb to the Tizi n Likemt pass, with a view of Toubkal, then down to Azib Likemt. Night in a bivouac.", "A long but fairly easy day over the Tizi n Ououraine pass, 3,120 m, with views of Toubkal and the Ifni dome, 3,876 m. Night in a gite in Amsouzert.", "A short day past small villages to Lake Ifni, the only lake in the massif. Afternoon to rest or swim. Camp by the lake.", "Early start up a narrow gorge to the Tizi n Ouanoums pass, then a long zigzag path down to the refuge. Night at the refuge or in a camp.", "Leave before dawn for the summit of Toubkal, two to three hours on a stony path, with views over the Marrakech plain, the Anti-Atlas, Sirwa and M''Goun. About four hours down by Sidi Chamharouch to Imlil. Night in Imlil or Aroumd, or drive straight back.", "Breakfast, then back to your accommodation or the airport."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers from and back to your accommodation, a mountain guide, mules and muleteers, water on the walk, 6 lunches and 6 nights with dinner and breakfast.',
    `images` = '["/images/photos/trek-morocco-high-atlas.jpg"]',
    `imageAlt` = 'A walker among rocks and snow in a high valley',
    `featured` = false,
    `sortOrder` = 80,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/trek-morocco-high-atlas.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'high-atlas-family-trek-and-lake-ifni';

-- 9. Atlas Morocco Well-being
UPDATE `Experience` SET
    `slug` = 'atlas-morocco-well-being',
    `title` = 'Atlas Morocco Well-being',
    `type` = 'TOUR',
    `description` = 'A quiet week based in Ouirgane, a village of walnut and juniper forests: easy walks to Berber hamlets, village hammams and massages.',
    `days` = 8,
    `level` = 0,
    `startPoint` = 'Marrakech airport',
    `itinerary` = '["Your guide meets you at Marrakech airport and takes you to your riad or hotel.", "By the Atlas foothills, Tahanaout and Asni to Ouirgane. Hotel, lunch and a short walk.", "A day walk across the Marigha salt mines, their salt pans and terraced gardens. Picnic, back to Ouirgane and a simple village hammam.", "Walk the green Tassa Ouirgane valley and its villages, lunch in a family home, then an argan oil massage.", "Village to village through the Talat n Yakoub gorges and juniper and oak forest, with a visit to the Tin Mal mosque (ask whether visits are open). Picnic, then a relaxing massage.", "Taxi to the Azzaden valley, walk up to the Tizi n Tacht pass through terraced gardens and walnut trees, and back by taxi. Traditional hammam.", "A last walk in the Atlas, then one hour''s drive to Marrakech by Asni and its souk. Hotel.", "Transfer to the airport for your flight home."]',
    `pricing` = NULL,
    `priceFrom` = 0,
    `childrenDiscount` = false,
    `included` = 'Transfers, a local mountain guide, hammam sessions, riad or hotel nights, breakfasts and lunches. Please ask about dinners.',
    `images` = '["/images/photos/atlas-morocco-well-being.jpg"]',
    `imageAlt` = 'A candlelit hammam room',
    `featured` = false,
    `sortOrder` = 90,
    `published` = true,
    `metaTitle` = NULL,
    `metaDescription` = NULL,
    `ogImage` = '/images/photos/atlas-morocco-well-being.jpg',
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'well-being-tour-three-valleys-and-hammam';

-- Treks that are not on the page any more (none today): unpublish them.
UPDATE `Experience` SET `published` = false
WHERE `type` = 'TOUR' AND `slug` NOT IN ('hiking-ascent-mount-toubkal', 'ouirgane-hiking', 'atlas-mountains-valley', 'discover-villages-of-toubkal', 'ouirgane-trekking', 'mount-toubkal-trek', 'hiking-in-amizmiz-valley', 'trek-morocco-high-atlas', 'atlas-morocco-well-being');

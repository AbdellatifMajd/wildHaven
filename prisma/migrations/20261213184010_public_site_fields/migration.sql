-- Fields used by the public website (previously data/trips.json in the static site).

-- AlterTable: new columns first, so `duration` can be converted before it is dropped.
ALTER TABLE `Experience`
    ADD COLUMN `days` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `level` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `startPoint` VARCHAR(191) NULL,
    ADD COLUMN `itinerary` JSON NULL,
    ADD COLUMN `pricing` JSON NULL,
    ADD COLUMN `childrenDiscount` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `included` TEXT NULL,
    ADD COLUMN `imageAlt` VARCHAR(191) NULL,
    ADD COLUMN `imagePosition` VARCHAR(20) NOT NULL DEFAULT '50% 50%',
    ADD COLUMN `featured` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `sortOrder` INTEGER NOT NULL DEFAULT 0;

-- Free-text durations ("3 jours / 2 nuits", "Journée") become a number of days:
-- the first number found, or 1 when there is none.
UPDATE `Experience`
SET `days` = GREATEST(1, CAST(COALESCE(NULLIF(REGEXP_SUBSTR(`duration`, '[0-9]+'), ''), '1') AS UNSIGNED));

ALTER TABLE `Experience` DROP COLUMN `duration`;

-- CreateIndex
CREATE INDEX `Experience_published_sortOrder_idx` ON `Experience`(`published`, `sortOrder`);

-- CreateTable
CREATE TABLE `SiteSettings` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `place` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phones` JSON NOT NULL,
    `whatsapp` VARCHAR(20) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Additive only: new nullable columns and one new table. The previous version of the app
-- ignores them, so it keeps working on this schema (rollback without touching the database).

-- AlterTable: formula chosen by the visitor (e.g. "2-hour ride").
ALTER TABLE `Booking` ADD COLUMN `formula` VARCHAR(191) NULL;

-- AlterTable: formulas, optional services, exclusions and extra sections of a trip page.
ALTER TABLE `Experience`
    ADD COLUMN `formulas` JSON NULL,
    ADD COLUMN `extras` TEXT NULL,
    ADD COLUMN `notIncluded` TEXT NULL,
    ADD COLUMN `details` TEXT NULL;

-- AlterTable: photo of the "Meals" row of the home page.
ALTER TABLE `SiteSettings`
    ADD COLUMN `mealsImage` VARCHAR(191) NULL,
    ADD COLUMN `mealsImageAlt` VARCHAR(191) NULL;

-- CreateTable: map and itinerary of an experience.
CREATE TABLE `ExperienceMap` (
    `experienceId` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'REVIEW', 'VERIFIED') NOT NULL DEFAULT 'DRAFT',
    `visible` BOOLEAN NOT NULL DEFAULT false,
    `stops` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`experienceId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ExperienceMap` ADD CONSTRAINT `ExperienceMap_experienceId_fkey` FOREIGN KEY (`experienceId`) REFERENCES `Experience`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Presentation of an experience: end point, confirmed distance and climb, strong points,
-- guide's advice, questions, alt texts of the photos. Every column is optional: existing
-- experiences are unchanged. Former addresses of published pages (permanent redirects).

-- AlterTable
ALTER TABLE `Experience` ADD COLUMN `ascentM` INTEGER NULL,
    ADD COLUMN `distanceKm` DOUBLE NULL,
    ADD COLUMN `endPoint` VARCHAR(191) NULL,
    ADD COLUMN `faq` JSON NULL,
    ADD COLUMN `guideTip` TEXT NULL,
    ADD COLUMN `highlights` TEXT NULL,
    ADD COLUMN `imageAlts` JSON NULL,
    ADD COLUMN `publishedAt` DATETIME(3) NULL;

-- Existing experiences keep their address, published or not: it may already be known.
UPDATE `Experience` SET `publishedAt` = `createdAt`;

-- CreateTable
CREATE TABLE `FormerSlug` (
    `kind` VARCHAR(20) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`kind`, `slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

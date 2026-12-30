-- Official pages of the business, presentation of the team and licence. Optional columns.

-- AlterTable
ALTER TABLE `SiteSettings` ADD COLUMN `about` JSON NULL,
    ADD COLUMN `licence` VARCHAR(191) NULL,
    ADD COLUMN `profiles` JSON NULL;

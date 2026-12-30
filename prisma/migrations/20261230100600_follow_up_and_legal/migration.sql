-- Private note of the team on a booking, messages already answered and their language, and what the
-- privacy page says about the business. Optional columns.

-- AlterTable
ALTER TABLE `Booking` ADD COLUMN `teamNote` TEXT NULL;

-- AlterTable
ALTER TABLE `ContactMessage` ADD COLUMN `answeredAt` DATETIME(3) NULL,
    ADD COLUMN `locale` VARCHAR(5) NULL;

-- AlterTable
ALTER TABLE `SiteSettings` ADD COLUMN `legal` JSON NULL;

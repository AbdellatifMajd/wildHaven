-- Reviews written through a personal link, their moderation, and the language of a booking
-- request. Only a new table and optional columns.

-- CreateTable
CREATE TABLE `ReviewInvite` (
    `id` VARCHAR(191) NOT NULL,
    `experienceId` VARCHAR(191) NOT NULL,
    `bookingId` VARCHAR(191) NULL,
    `recipient` VARCHAR(191) NULL,
    `locale` VARCHAR(5) NOT NULL DEFAULT 'en',
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ReviewInvite_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `Booking` ADD COLUMN `locale` VARCHAR(5) NULL;

-- AlterTable
ALTER TABLE `Testimonial` ADD COLUMN `inviteId` VARCHAR(191) NULL,
    ADD COLUMN `locale` VARCHAR(5) NULL,
    ADD COLUMN `origin` ENUM('INVITE', 'TEAM') NULL,
    ADD COLUMN `photos` JSON NULL,
    ADD COLUMN `rejectedAt` DATETIME(3) NULL,
    ADD COLUMN `rejectionReason` ENUM('SPAM', 'OFFENSIVE', 'PERSONAL_DATA', 'OFF_TOPIC', 'NOT_A_CUSTOMER', 'DUPLICATE', 'WITHDRAWN') NULL,
    ADD COLUMN `withdrawalRequestedAt` DATETIME(3) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Testimonial_inviteId_key` ON `Testimonial`(`inviteId`);

-- AddForeignKey
ALTER TABLE `Testimonial` ADD CONSTRAINT `Testimonial_inviteId_fkey` FOREIGN KEY (`inviteId`) REFERENCES `ReviewInvite`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReviewInvite` ADD CONSTRAINT `ReviewInvite_experienceId_fkey` FOREIGN KEY (`experienceId`) REFERENCES `Experience`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReviewInvite` ADD CONSTRAINT `ReviewInvite_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Audience of the public site (daily totals, without personal data) and daily use of the
-- writing assistant. Only new tables.

-- CreateTable
CREATE TABLE `AnalyticsCount` (
    `day` DATE NOT NULL,
    `event` VARCHAR(40) NOT NULL,
    `subject` VARCHAR(191) NOT NULL DEFAULT '',
    `country` VARCHAR(2) NOT NULL DEFAULT '',
    `count` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`day`, `event`, `subject`, `country`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AnalyticsSeen` (
    `day` DATE NOT NULL,
    `hash` CHAR(64) NOT NULL,

    PRIMARY KEY (`day`, `hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AnalyticsSalt` (
    `day` DATE NOT NULL,
    `salt` CHAR(64) NOT NULL,

    PRIMARY KEY (`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssistantUsage` (
    `day` DATE NOT NULL,
    `calls` INTEGER NOT NULL DEFAULT 0,
    `inputTokens` INTEGER NOT NULL DEFAULT 0,
    `outputTokens` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

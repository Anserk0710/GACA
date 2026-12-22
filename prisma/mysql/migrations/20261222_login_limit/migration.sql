CREATE TABLE `LoginLimit` (
    `bucket` VARCHAR(191) NOT NULL,
    `attempts` INTEGER NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    INDEX `LoginLimit_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`bucket`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

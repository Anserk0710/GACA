-- AlterTable
ALTER TABLE `AparInspection` ADD COLUMN `bracketCondition` VARCHAR(191) NULL,
    ADD COLUMN `inspectorName` VARCHAR(191) NULL,
    ADD COLUMN `leverCondition` VARCHAR(191) NULL,
    ADD COLUMN `resolution` VARCHAR(191) NULL,
    ADD COLUMN `resolvedAt` DATETIME(3) NULL,
    ADD COLUMN `signature` JSON NULL;


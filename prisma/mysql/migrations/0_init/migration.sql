-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN_GA', 'MANAGER', 'PIC_ASSET', 'USER', 'VIEWER') NOT NULL DEFAULT 'USER',
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_idx`(`role`),
    INDEX `User_status_idx`(`status`),
    INDEX `User_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Branch` (
    `id` VARCHAR(191) NOT NULL,
    `branchCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `province` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Branch_branchCode_key`(`branchCode`),
    INDEX `Branch_branchCode_idx`(`branchCode`),
    INDEX `Branch_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Department` (
    `id` VARCHAR(191) NOT NULL,
    `departmentCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `branchId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Department_branchId_idx`(`branchId`),
    INDEX `Department_isActive_idx`(`isActive`),
    UNIQUE INDEX `Department_branchId_departmentCode_key`(`branchId`, `departmentCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Employee` (
    `id` VARCHAR(191) NOT NULL,
    `employeeNumber` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `jobTitle` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `userId` VARCHAR(191) NULL,
    `branchId` VARCHAR(191) NOT NULL,
    `departmentId` VARCHAR(191) NULL,
    `locationId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Employee_employeeNumber_key`(`employeeNumber`),
    UNIQUE INDEX `Employee_email_key`(`email`),
    UNIQUE INDEX `Employee_userId_key`(`userId`),
    INDEX `Employee_branchId_idx`(`branchId`),
    INDEX `Employee_departmentId_idx`(`departmentId`),
    INDEX `Employee_locationId_idx`(`locationId`),
    INDEX `Employee_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Location` (
    `id` VARCHAR(191) NOT NULL,
    `locationCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `floor` VARCHAR(191) NULL,
    `room` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `branchId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Location_branchId_idx`(`branchId`),
    INDEX `Location_isActive_idx`(`isActive`),
    UNIQUE INDEX `Location_branchId_locationCode_key`(`branchId`, `locationCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetCategory` (
    `id` VARCHAR(191) NOT NULL,
    `categoryCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssetCategory_categoryCode_key`(`categoryCode`),
    INDEX `AssetCategory_categoryCode_idx`(`categoryCode`),
    INDEX `AssetCategory_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetType` (
    `id` VARCHAR(191) NOT NULL,
    `typeCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `categoryId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetType_categoryId_idx`(`categoryId`),
    INDEX `AssetType_isActive_idx`(`isActive`),
    UNIQUE INDEX `AssetType_categoryId_typeCode_key`(`categoryId`, `typeCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Asset` (
    `id` VARCHAR(191) NOT NULL,
    `assetCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `brand` VARCHAR(191) NULL,
    `model` VARCHAR(191) NULL,
    `serialNumber` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `status` ENUM('DRAFT', 'AVAILABLE', 'IN_USE', 'IN_TRANSFER', 'UNDER_MAINTENANCE', 'BROKEN', 'LOST', 'DISPOSED', 'ARCHIVED') NOT NULL DEFAULT 'AVAILABLE',
    `condition` ENUM('GOOD', 'FAIR', 'NEED_REPAIR', 'BROKEN', 'LOST') NOT NULL DEFAULT 'GOOD',
    `categoryId` VARCHAR(191) NOT NULL,
    `typeId` VARCHAR(191) NOT NULL,
    `currentBranchId` VARCHAR(191) NOT NULL,
    `currentDepartmentId` VARCHAR(191) NULL,
    `currentLocationId` VARCHAR(191) NULL,
    `currentPicEmployeeId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Asset_assetCode_key`(`assetCode`),
    UNIQUE INDEX `Asset_serialNumber_key`(`serialNumber`),
    INDEX `Asset_assetCode_idx`(`assetCode`),
    INDEX `Asset_serialNumber_idx`(`serialNumber`),
    INDEX `Asset_status_idx`(`status`),
    INDEX `Asset_condition_idx`(`condition`),
    INDEX `Asset_categoryId_idx`(`categoryId`),
    INDEX `Asset_typeId_idx`(`typeId`),
    INDEX `Asset_currentBranchId_idx`(`currentBranchId`),
    INDEX `Asset_currentDepartmentId_idx`(`currentDepartmentId`),
    INDEX `Asset_currentLocationId_idx`(`currentLocationId`),
    INDEX `Asset_currentPicEmployeeId_idx`(`currentPicEmployeeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetPurchase` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `purchaseDate` DATETIME(3) NULL,
    `supplierName` VARCHAR(191) NULL,
    `invoiceNumber` VARCHAR(191) NULL,
    `purchasePrice` DECIMAL(14, 2) NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'IDR',
    `warrantyStartDate` DATETIME(3) NULL,
    `warrantyEndDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssetPurchase_assetId_key`(`assetId`),
    INDEX `AssetPurchase_purchaseDate_idx`(`purchaseDate`),
    INDEX `AssetPurchase_invoiceNumber_idx`(`invoiceNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetPhoto` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `publicUrl` VARCHAR(191) NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `uploadedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetPhoto_assetId_idx`(`assetId`),
    INDEX `AssetPhoto_isPrimary_idx`(`isPrimary`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetDocument` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `documentType` ENUM('PURCHASE_INVOICE', 'WARRANTY', 'ASSET_PHOTO', 'TRANSFER_PDF', 'BROKEN_BA_PDF', 'LOST_BA_PDF', 'ASSET_DOCUMENT', 'INCIDENT_EVIDENCE', 'OTHER') NOT NULL DEFAULT 'ASSET_DOCUMENT',
    `title` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `publicUrl` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `uploadedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetDocument_assetId_idx`(`assetId`),
    INDEX `AssetDocument_documentType_idx`(`documentType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetQrCode` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `qrValue` VARCHAR(191) NOT NULL,
    `qrImageUrl` VARCHAR(191) NULL,
    `generatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `generatedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssetQrCode_assetId_key`(`assetId`),
    UNIQUE INDEX `AssetQrCode_qrValue_key`(`qrValue`),
    INDEX `AssetQrCode_qrValue_idx`(`qrValue`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetMovement` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `movementType` ENUM('CREATED', 'ASSIGNED', 'TRANSFERRED', 'RETURNED', 'LOST_FOUND', 'DISPOSED', 'CONDITION_CHANGED', 'MAINTENANCE') NOT NULL,
    `fromBranchName` VARCHAR(191) NULL,
    `toBranchName` VARCHAR(191) NULL,
    `fromDepartmentName` VARCHAR(191) NULL,
    `toDepartmentName` VARCHAR(191) NULL,
    `fromLocationName` VARCHAR(191) NULL,
    `toLocationName` VARCHAR(191) NULL,
    `fromPicName` VARCHAR(191) NULL,
    `toPicName` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `transferId` VARCHAR(191) NULL,
    `incidentId` VARCHAR(191) NULL,
    `changedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AssetMovement_assetId_idx`(`assetId`),
    INDEX `AssetMovement_movementType_idx`(`movementType`),
    INDEX `AssetMovement_transferId_idx`(`transferId`),
    INDEX `AssetMovement_incidentId_idx`(`incidentId`),
    INDEX `AssetMovement_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetTransfer` (
    `id` VARCHAR(191) NOT NULL,
    `transferNumber` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `status` ENUM('REQUESTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'APPROVED', 'REJECTED', 'RELEASED', 'RECEIVED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
    `reason` VARCHAR(191) NULL,
    `gaNotes` VARCHAR(191) NULL,
    `rejectReason` VARCHAR(191) NULL,
    `revisionNotes` VARCHAR(191) NULL,
    `fromBranchId` VARCHAR(191) NULL,
    `toBranchId` VARCHAR(191) NULL,
    `fromDepartmentId` VARCHAR(191) NULL,
    `toDepartmentId` VARCHAR(191) NULL,
    `fromLocationId` VARCHAR(191) NULL,
    `toLocationId` VARCHAR(191) NULL,
    `fromPicEmployeeId` VARCHAR(191) NULL,
    `toPicEmployeeId` VARCHAR(191) NULL,
    `requestedByUserId` VARCHAR(191) NOT NULL,
    `reviewedByUserId` VARCHAR(191) NULL,
    `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewedAt` DATETIME(3) NULL,
    `releasedAt` DATETIME(3) NULL,
    `receivedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssetTransfer_transferNumber_key`(`transferNumber`),
    INDEX `AssetTransfer_transferNumber_idx`(`transferNumber`),
    INDEX `AssetTransfer_assetId_idx`(`assetId`),
    INDEX `AssetTransfer_status_idx`(`status`),
    INDEX `AssetTransfer_requestedByUserId_idx`(`requestedByUserId`),
    INDEX `AssetTransfer_reviewedByUserId_idx`(`reviewedByUserId`),
    INDEX `AssetTransfer_requestedAt_idx`(`requestedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetTransferSignature` (
    `id` VARCHAR(191) NOT NULL,
    `transferId` VARCHAR(191) NOT NULL,
    `signatureRole` ENUM('REQUESTER', 'OLD_PIC', 'NEW_PIC', 'GA', 'MANAGER', 'REPORTER') NOT NULL,
    `signerName` VARCHAR(191) NOT NULL,
    `signerTitle` VARCHAR(191) NULL,
    `signatureImageUrl` VARCHAR(191) NOT NULL,
    `signedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `signedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetTransferSignature_transferId_idx`(`transferId`),
    INDEX `AssetTransferSignature_signatureRole_idx`(`signatureRole`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transfer_public_documents` (
    `id` VARCHAR(191) NOT NULL,
    `transferId` VARCHAR(191) NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `revokedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `transfer_public_documents_transferId_key`(`transferId`),
    UNIQUE INDEX `transfer_public_documents_token_key`(`token`),
    INDEX `transfer_public_documents_token_idx`(`token`),
    INDEX `transfer_public_documents_transferId_idx`(`transferId`),
    INDEX `transfer_public_documents_revokedAt_idx`(`revokedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetIncident` (
    `id` VARCHAR(191) NOT NULL,
    `incidentNumber` VARCHAR(191) NOT NULL,
    `incidentType` ENUM('BROKEN', 'LOST') NOT NULL,
    `status` ENUM('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'BA_DRAFT', 'BA_SIGNING', 'BA_COMPLETED', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'SUBMITTED',
    `assetId` VARCHAR(191) NOT NULL,
    `branchId` VARCHAR(191) NULL,
    `locationId` VARCHAR(191) NULL,
    `reportedByUserId` VARCHAR(191) NOT NULL,
    `reviewedByUserId` VARCHAR(191) NULL,
    `incidentDate` DATETIME(3) NOT NULL,
    `chronology` VARCHAR(191) NOT NULL,
    `searchEffort` VARCHAR(191) NULL,
    `actionTaken` VARCHAR(191) NULL,
    `gaNotes` VARCHAR(191) NULL,
    `rejectReason` VARCHAR(191) NULL,
    `baNumber` VARCHAR(191) NULL,
    `baPdfUrl` VARCHAR(191) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssetIncident_incidentNumber_key`(`incidentNumber`),
    UNIQUE INDEX `AssetIncident_baNumber_key`(`baNumber`),
    INDEX `AssetIncident_incidentNumber_idx`(`incidentNumber`),
    INDEX `AssetIncident_incidentType_idx`(`incidentType`),
    INDEX `AssetIncident_status_idx`(`status`),
    INDEX `AssetIncident_assetId_idx`(`assetId`),
    INDEX `AssetIncident_branchId_idx`(`branchId`),
    INDEX `AssetIncident_locationId_idx`(`locationId`),
    INDEX `AssetIncident_reportedByUserId_idx`(`reportedByUserId`),
    INDEX `AssetIncident_incidentDate_idx`(`incidentDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetIncidentDocument` (
    `id` VARCHAR(191) NOT NULL,
    `incidentId` VARCHAR(191) NOT NULL,
    `documentType` ENUM('PURCHASE_INVOICE', 'WARRANTY', 'ASSET_PHOTO', 'TRANSFER_PDF', 'BROKEN_BA_PDF', 'LOST_BA_PDF', 'ASSET_DOCUMENT', 'INCIDENT_EVIDENCE', 'OTHER') NOT NULL DEFAULT 'INCIDENT_EVIDENCE',
    `title` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `publicUrl` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetIncidentDocument_incidentId_idx`(`incidentId`),
    INDEX `AssetIncidentDocument_documentType_idx`(`documentType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AssetIncidentSignature` (
    `id` VARCHAR(191) NOT NULL,
    `incidentId` VARCHAR(191) NOT NULL,
    `signatureRole` ENUM('REQUESTER', 'OLD_PIC', 'NEW_PIC', 'GA', 'MANAGER', 'REPORTER') NOT NULL,
    `signerName` VARCHAR(191) NOT NULL,
    `signerTitle` VARCHAR(191) NULL,
    `signatureImageUrl` VARCHAR(191) NOT NULL,
    `signedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `signedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AssetIncidentSignature_incidentId_idx`(`incidentId`),
    INDEX `AssetIncidentSignature_signatureRole_idx`(`signatureRole`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AparDetail` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `tubeSerialNumber` VARCHAR(191) NULL,
    `capacity` VARCHAR(191) NULL,
    `mediaType` VARCHAR(191) NULL,
    `placement` VARCHAR(191) NULL,
    `manufactureDate` DATETIME(3) NULL,
    `expiryDate` DATETIME(3) NULL,
    `lastInspectionDate` DATETIME(3) NULL,
    `nextInspectionDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AparDetail_assetId_key`(`assetId`),
    INDEX `AparDetail_expiryDate_idx`(`expiryDate`),
    INDEX `AparDetail_nextInspectionDate_idx`(`nextInspectionDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AparInspection` (
    `id` VARCHAR(191) NOT NULL,
    `aparDetailId` VARCHAR(191) NOT NULL,
    `inspectionDate` DATETIME(3) NOT NULL,
    `pressureStatus` VARCHAR(191) NULL,
    `sealCondition` VARCHAR(191) NULL,
    `hoseCondition` VARCHAR(191) NULL,
    `bodyCondition` VARCHAR(191) NULL,
    `leverCondition` VARCHAR(191) NULL,
    `bracketCondition` VARCHAR(191) NULL,
    `inspectorName` VARCHAR(191) NULL,
    `signature` JSON NULL,
    `resolvedAt` DATETIME(3) NULL,
    `resolution` VARCHAR(191) NULL,
    `result` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `nextInspectionDate` DATETIME(3) NULL,
    `inspectorUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AparInspection_aparDetailId_idx`(`aparDetailId`),
    INDEX `AparInspection_inspectionDate_idx`(`inspectionDate`),
    INDEX `AparInspection_nextInspectionDate_idx`(`nextInspectionDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VehicleDetail` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `plateNumber` VARCHAR(191) NULL,
    `vehicleType` VARCHAR(191) NULL,
    `engineNumber` VARCHAR(191) NULL,
    `chassisNumber` VARCHAR(191) NULL,
    `stnkNumber` VARCHAR(191) NULL,
    `stnkExpiryDate` DATETIME(3) NULL,
    `taxExpiryDate` DATETIME(3) NULL,
    `lastServiceDate` DATETIME(3) NULL,
    `nextServiceDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `VehicleDetail_assetId_key`(`assetId`),
    UNIQUE INDEX `VehicleDetail_plateNumber_key`(`plateNumber`),
    INDEX `VehicleDetail_plateNumber_idx`(`plateNumber`),
    INDEX `VehicleDetail_stnkExpiryDate_idx`(`stnkExpiryDate`),
    INDEX `VehicleDetail_taxExpiryDate_idx`(`taxExpiryDate`),
    INDEX `VehicleDetail_nextServiceDate_idx`(`nextServiceDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VehicleService` (
    `id` VARCHAR(191) NOT NULL,
    `vehicleDetailId` VARCHAR(191) NOT NULL,
    `serviceDate` DATETIME(3) NOT NULL,
    `workshopName` VARCHAR(191) NULL,
    `odometerKm` INTEGER NULL,
    `serviceType` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `cost` DECIMAL(14, 2) NULL,
    `nextServiceDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `VehicleService_vehicleDetailId_idx`(`vehicleDetailId`),
    INDEX `VehicleService_serviceDate_idx`(`serviceDate`),
    INDEX `VehicleService_nextServiceDate_idx`(`nextServiceDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MaintenanceRecord` (
    `id` VARCHAR(191) NOT NULL,
    `assetId` VARCHAR(191) NOT NULL,
    `maintenanceDate` DATETIME(3) NOT NULL,
    `maintenanceType` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `vendorName` VARCHAR(191) NULL,
    `cost` DECIMAL(14, 2) NULL,
    `nextMaintenanceDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MaintenanceRecord_assetId_idx`(`assetId`),
    INDEX `MaintenanceRecord_maintenanceDate_idx`(`maintenanceDate`),
    INDEX `MaintenanceRecord_nextMaintenanceDate_idx`(`nextMaintenanceDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ImportBatch` (
    `id` VARCHAR(191) NOT NULL,
    `moduleName` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `totalRows` INTEGER NOT NULL DEFAULT 0,
    `successRows` INTEGER NOT NULL DEFAULT 0,
    `failedRows` INTEGER NOT NULL DEFAULT 0,
    `createdByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ImportBatch_moduleName_idx`(`moduleName`),
    INDEX `ImportBatch_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ImportBatchRow` (
    `id` VARCHAR(191) NOT NULL,
    `batchId` VARCHAR(191) NOT NULL,
    `rowNumber` INTEGER NOT NULL,
    `status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
    `rawData` JSON NOT NULL,
    `errorMessage` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ImportBatchRow_batchId_idx`(`batchId`),
    INDEX `ImportBatchRow_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `action` ENUM('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'UPLOAD', 'DOWNLOAD', 'EXPORT', 'IMPORT', 'GENERATE_QR', 'GENERATE_PDF', 'TRANSFER_REQUEST', 'TRANSFER_RELEASE', 'TRANSFER_RECEIVE', 'INCIDENT_REPORT') NOT NULL,
    `tableName` VARCHAR(191) NOT NULL,
    `recordId` VARCHAR(191) NULL,
    `oldValue` JSON NULL,
    `newValue` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` VARCHAR(191) NULL,
    `userId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_action_idx`(`action`),
    INDEX `AuditLog_tableName_idx`(`tableName`),
    INDEX `AuditLog_recordId_idx`(`recordId`),
    INDEX `AuditLog_userId_idx`(`userId`),
    INDEX `AuditLog_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AppSetting` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `value` JSON NOT NULL,
    `description` VARCHAR(191) NULL,
    `updatedByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AppSetting_key_key`(`key`),
    INDEX `AppSetting_key_idx`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Department` ADD CONSTRAINT `Department_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Employee` ADD CONSTRAINT `Employee_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Employee` ADD CONSTRAINT `Employee_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Employee` ADD CONSTRAINT `Employee_departmentId_fkey` FOREIGN KEY (`departmentId`) REFERENCES `Department`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Employee` ADD CONSTRAINT `Employee_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `Location`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Location` ADD CONSTRAINT `Location_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetType` ADD CONSTRAINT `AssetType_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `AssetCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `AssetCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_typeId_fkey` FOREIGN KEY (`typeId`) REFERENCES `AssetType`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_currentBranchId_fkey` FOREIGN KEY (`currentBranchId`) REFERENCES `Branch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_currentDepartmentId_fkey` FOREIGN KEY (`currentDepartmentId`) REFERENCES `Department`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_currentLocationId_fkey` FOREIGN KEY (`currentLocationId`) REFERENCES `Location`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_currentPicEmployeeId_fkey` FOREIGN KEY (`currentPicEmployeeId`) REFERENCES `Employee`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetPurchase` ADD CONSTRAINT `AssetPurchase_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetPhoto` ADD CONSTRAINT `AssetPhoto_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetPhoto` ADD CONSTRAINT `AssetPhoto_uploadedByUserId_fkey` FOREIGN KEY (`uploadedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetDocument` ADD CONSTRAINT `AssetDocument_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetDocument` ADD CONSTRAINT `AssetDocument_uploadedByUserId_fkey` FOREIGN KEY (`uploadedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetQrCode` ADD CONSTRAINT `AssetQrCode_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetQrCode` ADD CONSTRAINT `AssetQrCode_generatedByUserId_fkey` FOREIGN KEY (`generatedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetMovement` ADD CONSTRAINT `AssetMovement_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetMovement` ADD CONSTRAINT `AssetMovement_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `AssetTransfer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetMovement` ADD CONSTRAINT `AssetMovement_incidentId_fkey` FOREIGN KEY (`incidentId`) REFERENCES `AssetIncident`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetMovement` ADD CONSTRAINT `AssetMovement_changedByUserId_fkey` FOREIGN KEY (`changedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_fromBranchId_fkey` FOREIGN KEY (`fromBranchId`) REFERENCES `Branch`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_toBranchId_fkey` FOREIGN KEY (`toBranchId`) REFERENCES `Branch`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_fromDepartmentId_fkey` FOREIGN KEY (`fromDepartmentId`) REFERENCES `Department`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_toDepartmentId_fkey` FOREIGN KEY (`toDepartmentId`) REFERENCES `Department`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_fromLocationId_fkey` FOREIGN KEY (`fromLocationId`) REFERENCES `Location`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_toLocationId_fkey` FOREIGN KEY (`toLocationId`) REFERENCES `Location`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_fromPicEmployeeId_fkey` FOREIGN KEY (`fromPicEmployeeId`) REFERENCES `Employee`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_toPicEmployeeId_fkey` FOREIGN KEY (`toPicEmployeeId`) REFERENCES `Employee`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_requestedByUserId_fkey` FOREIGN KEY (`requestedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransfer` ADD CONSTRAINT `AssetTransfer_reviewedByUserId_fkey` FOREIGN KEY (`reviewedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransferSignature` ADD CONSTRAINT `AssetTransferSignature_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `AssetTransfer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetTransferSignature` ADD CONSTRAINT `AssetTransferSignature_signedByUserId_fkey` FOREIGN KEY (`signedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transfer_public_documents` ADD CONSTRAINT `transfer_public_documents_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `AssetTransfer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transfer_public_documents` ADD CONSTRAINT `transfer_public_documents_revokedByUserId_fkey` FOREIGN KEY (`revokedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncident` ADD CONSTRAINT `AssetIncident_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncident` ADD CONSTRAINT `AssetIncident_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncident` ADD CONSTRAINT `AssetIncident_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `Location`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncident` ADD CONSTRAINT `AssetIncident_reportedByUserId_fkey` FOREIGN KEY (`reportedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncident` ADD CONSTRAINT `AssetIncident_reviewedByUserId_fkey` FOREIGN KEY (`reviewedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncidentDocument` ADD CONSTRAINT `AssetIncidentDocument_incidentId_fkey` FOREIGN KEY (`incidentId`) REFERENCES `AssetIncident`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncidentSignature` ADD CONSTRAINT `AssetIncidentSignature_incidentId_fkey` FOREIGN KEY (`incidentId`) REFERENCES `AssetIncident`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AssetIncidentSignature` ADD CONSTRAINT `AssetIncidentSignature_signedByUserId_fkey` FOREIGN KEY (`signedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AparDetail` ADD CONSTRAINT `AparDetail_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AparInspection` ADD CONSTRAINT `AparInspection_aparDetailId_fkey` FOREIGN KEY (`aparDetailId`) REFERENCES `AparDetail`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AparInspection` ADD CONSTRAINT `AparInspection_inspectorUserId_fkey` FOREIGN KEY (`inspectorUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VehicleDetail` ADD CONSTRAINT `VehicleDetail_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VehicleService` ADD CONSTRAINT `VehicleService_vehicleDetailId_fkey` FOREIGN KEY (`vehicleDetailId`) REFERENCES `VehicleDetail`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VehicleService` ADD CONSTRAINT `VehicleService_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MaintenanceRecord` ADD CONSTRAINT `MaintenanceRecord_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MaintenanceRecord` ADD CONSTRAINT `MaintenanceRecord_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ImportBatch` ADD CONSTRAINT `ImportBatch_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ImportBatchRow` ADD CONSTRAINT `ImportBatchRow_batchId_fkey` FOREIGN KEY (`batchId`) REFERENCES `ImportBatch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AppSetting` ADD CONSTRAINT `AppSetting_updatedByUserId_fkey` FOREIGN KEY (`updatedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

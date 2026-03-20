-- CreateTable
CREATE TABLE `Site` (
    `id` VARCHAR(36) NOT NULL,
    `dhycaId` VARCHAR(100) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `address` TEXT NULL,
    `region` VARCHAR(100) NULL,
    `operatingMode` VARCHAR(20) NOT NULL DEFAULT 'standard',
    `energyTypes` JSON NOT NULL,
    `applicableRubriques` JSON NOT NULL,
    `lastDhycaSync` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Site_dhycaId_key`(`dhycaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Equipment` (
    `id` VARCHAR(36) NOT NULL,
    `dhycaId` VARCHAR(100) NOT NULL,
    `siteId` VARCHAR(36) NOT NULL,
    `type` VARCHAR(100) NOT NULL,
    `label` VARCHAR(255) NULL,
    `characteristics` JSON NOT NULL,
    `installDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Equipment_dhycaId_key`(`dhycaId`),
    INDEX `Equipment_siteId_idx`(`siteId`),
    INDEX `Equipment_type_idx`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TestDefinition` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `frequency` VARCHAR(20) NOT NULL,
    `procedure` TEXT NULL,
    `expectedResponses` JSON NULL,
    `rules` JSON NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TestDefinition_frequency_idx`(`frequency`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TestAssignment` (
    `id` VARCHAR(36) NOT NULL,
    `siteId` VARCHAR(36) NOT NULL,
    `testDefinitionId` VARCHAR(36) NOT NULL,
    `periodStart` DATETIME(3) NOT NULL,
    `periodEnd` DATETIME(3) NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `completedAt` DATETIME(3) NULL,
    `completedBy` VARCHAR(36) NULL,
    `controlDate` DATETIME(3) NULL,
    `isConform` BOOLEAN NULL,
    `comment` TEXT NULL,
    `attachments` JSON NULL,
    `documentUrl` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TestAssignment_status_idx`(`status`),
    INDEX `TestAssignment_siteId_status_idx`(`siteId`, `status`),
    INDEX `TestAssignment_dueDate_idx`(`dueDate`),
    UNIQUE INDEX `TestAssignment_siteId_testDefinitionId_periodStart_key`(`siteId`, `testDefinitionId`, `periodStart`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(36) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `role` VARCHAR(30) NOT NULL DEFAULT 'station_manager',
    `authType` VARCHAR(20) NOT NULL DEFAULT 'local',
    `passwordHash` VARCHAR(255) NULL,
    `notificationPrefs` JSON NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `lastLogin` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_idx`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserSite` (
    `userId` VARCHAR(36) NOT NULL,
    `siteId` VARCHAR(36) NOT NULL,
    `role` VARCHAR(20) NOT NULL DEFAULT 'operator',

    PRIMARY KEY (`userId`, `siteId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `type` VARCHAR(30) NOT NULL,
    `subject` VARCHAR(255) NOT NULL,
    `body` TEXT NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `retryCount` INTEGER NOT NULL DEFAULT 0,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Notification_userId_idx`(`userId`),
    INDEX `Notification_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SyncLog` (
    `id` VARCHAR(36) NOT NULL,
    `syncType` VARCHAR(20) NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `sitesUpdated` INTEGER NOT NULL DEFAULT 0,
    `equipmentsUpdated` INTEGER NOT NULL DEFAULT 0,
    `errors` JSON NULL,
    `startedAt` DATETIME(3) NOT NULL,
    `completedAt` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Equipment` ADD CONSTRAINT `Equipment_siteId_fkey` FOREIGN KEY (`siteId`) REFERENCES `Site`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TestAssignment` ADD CONSTRAINT `TestAssignment_siteId_fkey` FOREIGN KEY (`siteId`) REFERENCES `Site`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TestAssignment` ADD CONSTRAINT `TestAssignment_testDefinitionId_fkey` FOREIGN KEY (`testDefinitionId`) REFERENCES `TestDefinition`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserSite` ADD CONSTRAINT `UserSite_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserSite` ADD CONSTRAINT `UserSite_siteId_fkey` FOREIGN KEY (`siteId`) REFERENCES `Site`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

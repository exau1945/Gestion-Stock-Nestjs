-- DropForeignKey
ALTER TABLE `AlerteStock` DROP FOREIGN KEY `AlerteStock_produitId_fkey`;
ALTER TABLE `EntreeStock` DROP FOREIGN KEY `EntreeStock_fournisseurId_fkey`;
ALTER TABLE `EntreeStock` DROP FOREIGN KEY `EntreeStock_produitId_fkey`;
ALTER TABLE `JournalActivite` DROP FOREIGN KEY `JournalActivite_utilisateurId_fkey`;
ALTER TABLE `LigneVente` DROP FOREIGN KEY `LigneVente_produitId_fkey`;
ALTER TABLE `LigneVente` DROP FOREIGN KEY `LigneVente_venteId_fkey`;
ALTER TABLE `Paiement` DROP FOREIGN KEY `Paiement_venteId_fkey`;
ALTER TABLE `SortieStock` DROP FOREIGN KEY `SortieStock_produitId_fkey`;
ALTER TABLE `Vente` DROP FOREIGN KEY `Vente_utilisateurId_fkey`;

-- DropIndex
DROP INDEX `AlerteStock_produitId_fkey` ON `AlerteStock`;
DROP INDEX `EntreeStock_fournisseurId_fkey` ON `EntreeStock`;
DROP INDEX `EntreeStock_produitId_fkey` ON `EntreeStock`;
DROP INDEX `JournalActivite_utilisateurId_fkey` ON `JournalActivite`;
DROP INDEX `LigneVente_produitId_fkey` ON `LigneVente`;
DROP INDEX `LigneVente_venteId_fkey` ON `LigneVente`;
DROP INDEX `Paiement_venteId_fkey` ON `Paiement`;
DROP INDEX `SortieStock_produitId_fkey` ON `SortieStock`;
DROP INDEX `Vente_utilisateurId_fkey` ON `Vente`;

-- AlterTable
ALTER TABLE `AlerteStock` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `produitId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `EntreeStock` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `produitId` VARCHAR(191) NOT NULL,
    MODIFY `fournisseurId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `Fournisseur` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `JournalActivite` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `utilisateurId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `LigneVente` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `venteId` VARCHAR(191) NOT NULL,
    MODIFY `produitId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `Paiement` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `venteId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `Produit` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `SortieStock` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `produitId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `Utilisateur` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

ALTER TABLE `Vente` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `utilisateurId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AddForeignKey
ALTER TABLE `EntreeStock` ADD CONSTRAINT `EntreeStock_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `EntreeStock` ADD CONSTRAINT `EntreeStock_fournisseurId_fkey` FOREIGN KEY (`fournisseurId`) REFERENCES `Fournisseur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `SortieStock` ADD CONSTRAINT `SortieStock_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Vente` ADD CONSTRAINT `Vente_utilisateurId_fkey` FOREIGN KEY (`utilisateurId`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `LigneVente` ADD CONSTRAINT `LigneVente_venteId_fkey` FOREIGN KEY (`venteId`) REFERENCES `Vente`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `LigneVente` ADD CONSTRAINT `LigneVente_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Paiement` ADD CONSTRAINT `Paiement_venteId_fkey` FOREIGN KEY (`venteId`) REFERENCES `Vente`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `AlerteStock` ADD CONSTRAINT `AlerteStock_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `JournalActivite` ADD CONSTRAINT `JournalActivite_utilisateurId_fkey` FOREIGN KEY (`utilisateurId`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
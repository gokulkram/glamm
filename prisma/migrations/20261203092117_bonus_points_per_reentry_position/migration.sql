-- AlterTable
ALTER TABLE "BonusPointLedger" ADD COLUMN     "reEntryPlacementId" TEXT;

-- CreateIndex
CREATE INDEX "BonusPointLedger_reEntryPlacementId_idx" ON "BonusPointLedger"("reEntryPlacementId");

-- AddForeignKey
ALTER TABLE "BonusPointLedger" ADD CONSTRAINT "BonusPointLedger_reEntryPlacementId_fkey" FOREIGN KEY ("reEntryPlacementId") REFERENCES "ReEntryPlacement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

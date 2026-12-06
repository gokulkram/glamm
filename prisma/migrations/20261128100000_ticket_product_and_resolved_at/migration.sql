-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN "productId" TEXT,
ADD COLUMN "resolvedAt" TIMESTAMP(3);

-- Backfill: tickets already resolved/closed get their last-updated time as an
-- approximate resolution time.
UPDATE "SupportTicket" SET "resolvedAt" = "updatedAt" WHERE "status" IN ('RESOLVED', 'CLOSED');

-- CreateIndex
CREATE INDEX "SupportTicket_type_status_createdAt_idx" ON "SupportTicket"("type", "status", "createdAt");

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

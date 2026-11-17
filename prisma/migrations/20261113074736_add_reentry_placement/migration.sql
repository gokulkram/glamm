-- CreateTable
CREATE TABLE "ReEntryPlacement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "parentId" TEXT,
    "level" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "path" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReEntryPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReEntryPlacement_orderId_key" ON "ReEntryPlacement"("orderId");

-- CreateIndex
CREATE INDEX "ReEntryPlacement_path_idx" ON "ReEntryPlacement"("path");

-- CreateIndex
CREATE UNIQUE INDEX "ReEntryPlacement_parentId_position_key" ON "ReEntryPlacement"("parentId", "position");

-- AddForeignKey
ALTER TABLE "ReEntryPlacement" ADD CONSTRAINT "ReEntryPlacement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReEntryPlacement" ADD CONSTRAINT "ReEntryPlacement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReEntryPlacement" ADD CONSTRAINT "ReEntryPlacement_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ReEntryPlacement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "BonusPointLedger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT,
    "status" "PointStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BonusPointLedger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BonusPointLedger_userId_status_idx" ON "BonusPointLedger"("userId", "status");

-- AddForeignKey
ALTER TABLE "BonusPointLedger" ADD CONSTRAINT "BonusPointLedger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

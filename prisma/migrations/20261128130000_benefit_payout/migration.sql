-- CreateTable
CREATE TABLE "BenefitPayout" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "tier" INTEGER,
    "amountInr" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "transactionRef" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BenefitPayout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BenefitPayout_userId_kind_idx" ON "BenefitPayout"("userId", "kind");

-- CreateIndex
CREATE INDEX "BenefitPayout_kind_paidAt_idx" ON "BenefitPayout"("kind", "paidAt");

-- AddForeignKey
ALTER TABLE "BenefitPayout" ADD CONSTRAINT "BenefitPayout_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BenefitPayout" ADD CONSTRAINT "BenefitPayout_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

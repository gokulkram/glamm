-- CreateTable
CREATE TABLE "ReferralLinkVisit" (
    "id" TEXT NOT NULL,
    "refCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReferralLinkVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuplicateReferralAttempt" (
    "id" TEXT NOT NULL,
    "refCode" TEXT NOT NULL,
    "attemptedEmail" TEXT NOT NULL,
    "attemptedMobile" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuplicateReferralAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReferralLinkVisit_refCode_idx" ON "ReferralLinkVisit"("refCode");

-- CreateIndex
CREATE INDEX "DuplicateReferralAttempt_refCode_idx" ON "DuplicateReferralAttempt"("refCode");

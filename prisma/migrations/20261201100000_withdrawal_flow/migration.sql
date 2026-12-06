-- Withdrawal request form: new statuses, charges/TDS/net payable, UPI ID,
-- bank snapshot, OTP verification and member cancellation.

-- AlterEnum
ALTER TYPE "WithdrawalStatus" ADD VALUE 'UNDER_REVIEW' AFTER 'PENDING';
ALTER TYPE "WithdrawalStatus" ADD VALUE 'PROCESSING' AFTER 'APPROVED';
ALTER TYPE "WithdrawalStatus" ADD VALUE 'CANCELLED' AFTER 'REJECTED';

-- AlterTable
ALTER TABLE "WithdrawalRequest"
    ADD COLUMN "chargesInr" DECIMAL(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN "tdsInr" DECIMAL(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN "netPayableInr" DECIMAL(10,2),
    ADD COLUMN "upiId" TEXT,
    ADD COLUMN "bankAccountHolder" TEXT,
    ADD COLUMN "bankAccountNumber" TEXT,
    ADD COLUMN "bankIfscCode" TEXT,
    ADD COLUMN "bankName" TEXT,
    ADD COLUMN "otpVerifiedAt" TIMESTAMP(3),
    ADD COLUMN "cancelledAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WithdrawalOtp" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WithdrawalOtp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WithdrawalOtp_userId_createdAt_idx" ON "WithdrawalOtp"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "WithdrawalOtp" ADD CONSTRAINT "WithdrawalOtp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

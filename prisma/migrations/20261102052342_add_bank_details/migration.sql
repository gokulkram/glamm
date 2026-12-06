-- AlterTable
ALTER TABLE "MemberProfile"
  ADD COLUMN "bankAccountHolderName" TEXT,
  ADD COLUMN "bankName" TEXT,
  ADD COLUMN "bankAccountNumber" TEXT,
  ADD COLUMN "bankIfscCode" TEXT,
  ADD COLUMN "bankBranchName" TEXT;

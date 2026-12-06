-- Photo approval: uploads wait in a pending column until an admin approves them.
-- Existing photos are left as they are (treated as already approved).

-- AlterTable
ALTER TABLE "User" ADD COLUMN "pendingPhotoUrl" TEXT,
ADD COLUMN "photoSubmittedAt" TIMESTAMP(3),
ADD COLUMN "photoRejectionReason" TEXT;

-- AlterTable
ALTER TABLE "MemberProfile" ADD COLUMN "pendingCoverPhotoUrl" TEXT,
ADD COLUMN "coverPhotoSubmittedAt" TIMESTAMP(3),
ADD COLUMN "coverPhotoRejectionReason" TEXT;

-- CreateIndex
CREATE INDEX "User_photoSubmittedAt_idx" ON "User"("photoSubmittedAt");

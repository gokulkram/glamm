-- CreateEnum
CREATE TYPE "ChatReachability" AS ENUM ('LEGS_ONLY', 'ALL_COMPANY');

-- AlterTable
ALTER TABLE "MemberProfile"
  ADD COLUMN "showPhotoToOthers" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "showOnlineStatus" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "chatReachability" "ChatReachability" NOT NULL DEFAULT 'LEGS_ONLY';

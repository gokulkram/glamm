-- CreateEnum
CREATE TYPE "CricketPaymentStatus" AS ENUM ('PENDING', 'PAID', 'WAIVED');

-- AlterTable
ALTER TABLE "CricketTeam" ADD COLUMN     "captainMobile" TEXT,
ADD COLUMN     "captainName" TEXT,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "managerMobile" TEXT,
ADD COLUMN     "managerName" TEXT,
ADD COLUMN     "ownerName" TEXT,
ADD COLUMN     "paymentStatus" "CricketPaymentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "viceCaptainMobile" TEXT,
ADD COLUMN     "viceCaptainName" TEXT;

-- AlterTable
ALTER TABLE "CricketTeamMember" ADD COLUMN     "idProofFileName" TEXT,
ADD COLUMN     "idProofStorageKey" TEXT,
ADD COLUMN     "photoUrl" TEXT;

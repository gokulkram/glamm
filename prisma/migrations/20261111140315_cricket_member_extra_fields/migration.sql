/*
  Warnings:

  - Added the required column `city` to the `CricketTeamMember` table without a default value. This is not possible if the table is not empty.
  - Added the required column `dateOfBirth` to the `CricketTeamMember` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CricketTeamMember" ADD COLUMN     "city" TEXT NOT NULL,
ADD COLUMN     "dateOfBirth" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "nickname" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "lastActiveAt" TIMESTAMP(3);

-- CreateEnum
CREATE TYPE "FriendRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateTable
CREATE TABLE "FriendRequest" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" "FriendRequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "FriendRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FriendRequest_senderId_receiverId_key" ON "FriendRequest"("senderId", "receiverId");

-- CreateIndex
CREATE INDEX "FriendRequest_receiverId_status_idx" ON "FriendRequest"("receiverId", "status");

-- CreateIndex
CREATE INDEX "FriendRequest_senderId_status_idx" ON "FriendRequest"("senderId", "status");

-- AddForeignKey
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill: chat used to be auto-allowed between a direct sponsor/downline
-- pair with no explicit request. Any pair that already has messages is
-- grandfathered in as accepted friends so existing conversations don't
-- suddenly become inaccessible under the new request/accept model.
INSERT INTO "FriendRequest" ("id", "senderId", "receiverId", "status", "createdAt", "respondedAt")
SELECT DISTINCT ON (pair."senderId", pair."receiverId")
  gen_random_uuid()::text,
  pair."senderId",
  pair."receiverId",
  'ACCEPTED',
  NOW(),
  NOW()
FROM (
  SELECT LEAST("senderId", "receiverId") AS "senderId", GREATEST("senderId", "receiverId") AS "receiverId"
  FROM "Message"
) AS pair
ON CONFLICT ("senderId", "receiverId") DO NOTHING;

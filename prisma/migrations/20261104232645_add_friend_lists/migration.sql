-- CreateTable
CREATE TABLE "FriendList" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FriendList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FriendListMember" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FriendListMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FriendList_ownerId_name_key" ON "FriendList"("ownerId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "FriendListMember_listId_memberId_key" ON "FriendListMember"("listId", "memberId");

-- AddForeignKey
ALTER TABLE "FriendList" ADD CONSTRAINT "FriendList_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendListMember" ADD CONSTRAINT "FriendListMember_listId_fkey" FOREIGN KEY ("listId") REFERENCES "FriendList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendListMember" ADD CONSTRAINT "FriendListMember_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

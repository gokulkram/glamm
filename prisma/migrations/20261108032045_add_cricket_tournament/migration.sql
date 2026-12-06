-- CreateTable
CREATE TABLE "CricketTeam" (
    "id" TEXT NOT NULL,
    "teamCode" TEXT NOT NULL,
    "teamName" TEXT NOT NULL,
    "registeredById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CricketTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CricketTeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "mobile" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "CricketTeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CricketTeam_teamCode_key" ON "CricketTeam"("teamCode");

-- CreateIndex
CREATE UNIQUE INDEX "CricketTeam_registeredById_key" ON "CricketTeam"("registeredById");

-- CreateIndex
CREATE UNIQUE INDEX "CricketTeamMember_teamId_position_key" ON "CricketTeamMember"("teamId", "position");

-- AddForeignKey
ALTER TABLE "CricketTeam" ADD CONSTRAINT "CricketTeam_registeredById_fkey" FOREIGN KEY ("registeredById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CricketTeamMember" ADD CONSTRAINT "CricketTeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "CricketTeam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

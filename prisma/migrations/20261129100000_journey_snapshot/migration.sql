-- 50-day journey results, recorded once at day 50 and never changed afterwards.

-- CreateTable
CREATE TABLE "JourneySnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "registeredAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "silver" INTEGER NOT NULL,
    "bonus" INTEGER NOT NULL,
    "prizeStage" INTEGER,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JourneySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JourneySnapshot_userId_key" ON "JourneySnapshot"("userId");

-- AddForeignKey
ALTER TABLE "JourneySnapshot" ADD CONSTRAINT "JourneySnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateEnum
CREATE TYPE "TicketType" AS ENUM ('COMPLAINT', 'QUERY', 'DISPUTE', 'OTHER');

-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "type" "TicketType" NOT NULL DEFAULT 'OTHER';

-- CreateTable
CREATE TABLE "SupportCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SupportCategory_name_key" ON "SupportCategory"("name");

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SupportCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

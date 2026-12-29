-- CreateEnum
CREATE TYPE "GiveawayBookmarkStatus" AS ENUM ('SAVED', 'CLAIMED', 'SKIPPED');

-- CreateTable
CREATE TABLE "GiveawayBookmark" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "giveawayId" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "platforms" VARCHAR(255) NOT NULL,
    "worthUsd" DECIMAL(10,2),
    "thumbnailUrl" TEXT,
    "giveawayUrl" TEXT NOT NULL,
    "endDate" TIMESTAMP(3),
    "status" "GiveawayBookmarkStatus" NOT NULL DEFAULT 'SAVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiveawayBookmark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GiveawayBookmark_userId_createdAt_id_idx" ON "GiveawayBookmark"("userId", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "GiveawayBookmark_userId_giveawayId_key" ON "GiveawayBookmark"("userId", "giveawayId");

-- AddForeignKey
ALTER TABLE "GiveawayBookmark" ADD CONSTRAINT "GiveawayBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

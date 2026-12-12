-- CreateTable
CREATE TABLE "SearchPreset" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "title" VARCHAR(100),
    "minPrice" INTEGER,
    "maxPrice" INTEGER,
    "storeIds" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SearchPreset_userId_createdAt_id_idx" ON "SearchPreset"("userId", "createdAt", "id");

-- AddForeignKey
ALTER TABLE "SearchPreset" ADD CONSTRAINT "SearchPreset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

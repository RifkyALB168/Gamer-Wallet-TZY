CREATE TABLE "BudgetPlan" (
    "id" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT,
    "monthlyIdr" INTEGER NOT NULL,
    "totalIdr" INTEGER NOT NULL,
    "months" INTEGER NOT NULL,
    "rateUsdIdr" DOUBLE PRECISION NOT NULL,
    "rateDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BudgetPlan_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BudgetPlan_userId_createdAt_idx" ON "BudgetPlan"("userId", "createdAt");

ALTER TABLE "BudgetPlan" ADD CONSTRAINT "BudgetPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

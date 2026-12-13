import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LlmModule } from "../llm/llm.module";
import { PrismaModule } from "../prisma/prisma.module";
import { BudgetPlansController } from "./budget-plans.controller";
import { BudgetPlansService } from "./budget-plans.service";

// PrismaModule dan LlmModule tidak global, jadi keduanya di-import di sini
// bersama AuthModule, sama seperti modul wishlist.
@Module({
  imports: [AuthModule, PrismaModule, LlmModule],
  controllers: [BudgetPlansController],
  providers: [BudgetPlansService],
})
export class BudgetPlansModule {}

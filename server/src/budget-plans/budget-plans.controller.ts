import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Req, UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import { CreateBudgetPlanDto, ExplainBudgetPlanDto, UpdateBudgetPlanDto } from "./budget-plans.dto";
import { BudgetPlansService } from "./budget-plans.service";

@Controller("budget-plans")
@UseGuards(JwtAuthGuard)
export class BudgetPlansController {
  constructor(private readonly budgetPlans: BudgetPlansService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateBudgetPlanDto) {
    return this.budgetPlans.simpan(request.user.id, body.monthlyIdr, body.name);
  }

  @Post("ai/explain")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  explain(@Req() request: AuthenticatedRequest, @Body() body: ExplainBudgetPlanDto) {
    return this.budgetPlans.jelaskan(request.user.id, body.planId);
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  list(@Req() request: AuthenticatedRequest) {
    return this.budgetPlans.daftar(request.user.id);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  find(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.budgetPlans.detail(request.user.id, id);
  }

  @Patch(":id")
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: UpdateBudgetPlanDto,
  ) {
    return this.budgetPlans.ubah(request.user.id, id, body.monthlyIdr, body.name);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.budgetPlans.hapus(request.user.id, id);
  }
}

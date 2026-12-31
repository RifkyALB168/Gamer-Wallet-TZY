import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Req, UseGuards,
} from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiCreatedResponse,
  ApiGatewayTimeoutResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse,
  ApiOperation, ApiParam, ApiServiceUnavailableResponse, ApiTooManyRequestsResponse,
  ApiTags, ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import {
  BudgetPlanExplanationResponse, BudgetPlanResponse, CreateBudgetPlanDto,
  ExplainBudgetPlanDto, UpdateBudgetPlanDto,
} from "./budget-plans.dto";
import { BudgetPlansService } from "./budget-plans.service";

@ApiTags("Budget Planner")
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: "Sesi tidak valid atau kedaluwarsa." })
@ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
@Controller("budget-plans")
@UseGuards(JwtAuthGuard)
export class BudgetPlansController {
  constructor(private readonly budgetPlans: BudgetPlansService) {}

  @Post()
  @ApiOperation({ summary: "Simpan rencana dari Wishlist akun" })
  @ApiCreatedResponse({ type: BudgetPlanResponse })
  @ApiBadRequestResponse({ description: "Nominal atau nama rencana tidak valid." })
  @ApiBadGatewayResponse({ description: "Kurs belum tersedia." })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateBudgetPlanDto) {
    return this.budgetPlans.simpan(request.user.id, body.monthlyIdr, body.name);
  }

  @Post("ai/explain")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Jelaskan estimasi rencana tersimpan lewat Groq" })
  @ApiOkResponse({ type: BudgetPlanExplanationResponse })
  @ApiBadRequestResponse({ description: "ID rencana tidak valid." })
  @ApiNotFoundResponse({ description: "Rencana tidak ditemukan pada akun." })
  @ApiBadGatewayResponse({ description: "Groq gagal atau jawabannya tidak valid." })
  @ApiServiceUnavailableResponse({ description: "Groq belum dikonfigurasi atau sedang sibuk." })
  @ApiGatewayTimeoutResponse({ description: "Groq melewati batas waktu." })
  explain(@Req() request: AuthenticatedRequest, @Body() body: ExplainBudgetPlanDto) {
    return this.budgetPlans.jelaskan(request.user.id, body.planId);
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Daftar rencana anggaran akun" })
  @ApiOkResponse({ type: BudgetPlanResponse, isArray: true })
  list(@Req() request: AuthenticatedRequest) {
    return this.budgetPlans.daftar(request.user.id);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Ambil satu rencana anggaran milik akun" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: BudgetPlanResponse })
  @ApiBadRequestResponse({ description: "ID rencana tidak valid." })
  @ApiNotFoundResponse({ description: "Rencana tidak ditemukan pada akun." })
  find(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.budgetPlans.detail(request.user.id, id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Ubah rencana dan hitung ulang dari Wishlist" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: BudgetPlanResponse })
  @ApiBadRequestResponse({ description: "ID, nominal, atau nama rencana tidak valid." })
  @ApiNotFoundResponse({ description: "Rencana tidak ditemukan pada akun." })
  @ApiBadGatewayResponse({ description: "Kurs belum tersedia." })
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: UpdateBudgetPlanDto,
  ) {
    return this.budgetPlans.ubah(request.user.id, id, body.monthlyIdr, body.name);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Hapus rencana anggaran milik akun" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Rencana dihapus." })
  @ApiBadRequestResponse({ description: "ID rencana tidak valid." })
  @ApiNotFoundResponse({ description: "Rencana tidak ditemukan pada akun." })
  remove(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.budgetPlans.hapus(request.user.id, id);
  }
}

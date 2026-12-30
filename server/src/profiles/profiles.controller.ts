import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Patch, Post, Req, UseGuards,
} from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse,
  ApiCreatedResponse, ApiGatewayTimeoutResponse, ApiNoContentResponse, ApiNotFoundResponse,
  ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags, ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import { HomeSummaryResponse } from "./home-summary.dto";
import { HomeSummaryService } from "./home-summary.service";
import { CreateProfileDto, ProfileResponse, UpdateProfileDto } from "./profiles.dto";
import { ProfilesService } from "./profiles.service";

/**
 * Satu akun memiliki paling banyak satu profil, sehingga resource diakses lewat /profiles/me.
 * Identitas selalu diambil dari token, tidak pernah dari body atau path.
 */
@ApiTags("Profiles")
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: "Sesi hilang, tidak valid, atau kedaluwarsa." })
@ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
@Controller("profiles")
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(
    private readonly profiles: ProfilesService,
    private readonly homeSummary: HomeSummaryService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Buat profil pemain milik akun" })
  @ApiCreatedResponse({ type: ProfileResponse })
  @ApiBadRequestResponse({ description: "Input profil tidak valid." })
  @ApiConflictResponse({ description: "Profil untuk akun ini sudah ada." })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateProfileDto) {
    return this.profiles.create(request.user.id, body);
  }

  @Get("me")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Ambil profil pemain milik akun" })
  @ApiOkResponse({ type: ProfileResponse })
  @ApiNotFoundResponse({ description: "Profil belum dibuat." })
  findMine(@Req() request: AuthenticatedRequest) {
    return this.profiles.findMine(request.user.id);
  }

  @Patch("me")
  @ApiOperation({ summary: "Ubah profil pemain milik akun" })
  @ApiOkResponse({ type: ProfileResponse })
  @ApiBadRequestResponse({ description: "Input profil tidak valid." })
  @ApiNotFoundResponse({ description: "Profil belum dibuat." })
  updateMine(@Req() request: AuthenticatedRequest, @Body() body: UpdateProfileDto) {
    return this.profiles.updateMine(request.user.id, body);
  }

  @Delete("me")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Hapus profil pemain milik akun" })
  @ApiNoContentResponse({ description: "Profil dihapus." })
  @ApiNotFoundResponse({ description: "Profil belum dibuat." })
  removeMine(@Req() request: AuthenticatedRequest) {
    return this.profiles.removeMine(request.user.id);
  }

  @Post("ai/home-summary")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Minta ringkasan AI untuk deal dan giveaway aktif di Home" })
  @ApiOkResponse({ type: HomeSummaryResponse })
  @ApiBadGatewayResponse({ description: "Feed Home gagal dimuat atau keluaran AI tidak valid." })
  @ApiServiceUnavailableResponse({ description: "Groq belum dikonfigurasi atau kuota provider habis." })
  @ApiGatewayTimeoutResponse({ description: "Groq melewati batas waktu." })
  summarizeHome(@Req() request: AuthenticatedRequest) {
    return this.homeSummary.summarize(request.user.id);
  }
}

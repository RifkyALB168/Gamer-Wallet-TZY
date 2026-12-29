import { Body, Controller, Header, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiGatewayTimeoutResponse,
  ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags, ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import { GiveawayPickResponse, GiveawayPicksRequestDto } from "./giveaway-picks.dto";
import { GiveawayPicksService } from "./giveaway-picks.service";

@ApiTags("Game Gratis")
@ApiBearerAuth()
@Controller("giveaway-bookmarks/ai")
@UseGuards(JwtAuthGuard)
export class GiveawayPicksController {
  constructor(private readonly picks: GiveawayPicksService) {}

  @Post("picks")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Minta maksimal 3 rekomendasi dari giveaway aktif sesuai filter" })
  @ApiOkResponse({ type: GiveawayPickResponse, isArray: true })
  @ApiBadRequestResponse({ description: "Filter tidak valid atau tidak ada giveaway yang cocok." })
  @ApiUnauthorizedResponse({ description: "Sesi hilang, tidak valid, atau kedaluwarsa." })
  @ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
  @ApiBadGatewayResponse({ description: "GamerPower atau Groq gagal, atau sarannya tidak valid." })
  @ApiServiceUnavailableResponse({ description: "Groq belum dikonfigurasi atau kuota provider habis." })
  @ApiGatewayTimeoutResponse({ description: "GamerPower atau Groq melewati batas waktu." })
  pick(@Req() request: AuthenticatedRequest, @Body() body: GiveawayPicksRequestDto) {
    return this.picks.pick(request.user.id, body);
  }
}

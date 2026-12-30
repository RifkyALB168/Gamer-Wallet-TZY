import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Req, UseGuards,
} from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse,
  ApiCreatedResponse, ApiGatewayTimeoutResponse, ApiNoContentResponse, ApiNotFoundResponse,
  ApiOkResponse, ApiOperation, ApiParam, ApiTags, ApiTooManyRequestsResponse, ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import {
  CreateGiveawayBookmarkDto, GiveawayBookmarkResponse, UpdateGiveawayBookmarkDto,
} from "./giveaway-bookmarks.dto";
import { GiveawayBookmarksService } from "./giveaway-bookmarks.service";

@ApiTags("Game Gratis")
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: "Sesi hilang, tidak valid, atau kedaluwarsa." })
@ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
@Controller("giveaway-bookmarks")
@UseGuards(JwtAuthGuard)
export class GiveawayBookmarksController {
  constructor(private readonly bookmarks: GiveawayBookmarksService) {}

  @Post()
  @ApiOperation({ summary: "Simpan giveaway aktif ke bookmark akun" })
  @ApiCreatedResponse({ type: GiveawayBookmarkResponse })
  @ApiBadRequestResponse({ description: "ID giveaway tidak valid." })
  @ApiNotFoundResponse({ description: "Giveaway tidak ada di feed aktif." })
  @ApiConflictResponse({ description: "Giveaway sudah disimpan di akun ini." })
  @ApiBadGatewayResponse({ description: "Feed GamerPower gagal dimuat." })
  @ApiGatewayTimeoutResponse({ description: "GamerPower melewati batas waktu." })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateGiveawayBookmarkDto) {
    return this.bookmarks.create(request.user.id, body.giveawayId);
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Daftar bookmark giveaway akun" })
  @ApiOkResponse({ type: GiveawayBookmarkResponse, isArray: true })
  list(@Req() request: AuthenticatedRequest) {
    return this.bookmarks.list(request.user.id);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Ambil detail bookmark giveaway" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: GiveawayBookmarkResponse })
  @ApiBadRequestResponse({ description: "UUID bookmark tidak valid." })
  @ApiNotFoundResponse({ description: "Bookmark tidak ditemukan atau dimiliki akun lain." })
  find(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.bookmarks.find(request.user.id, id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Ubah status bookmark giveaway" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: GiveawayBookmarkResponse })
  @ApiBadRequestResponse({ description: "UUID bookmark atau status tidak valid." })
  @ApiNotFoundResponse({ description: "Bookmark tidak ditemukan atau dimiliki akun lain." })
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: UpdateGiveawayBookmarkDto,
  ) {
    return this.bookmarks.update(request.user.id, id, body.status);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Hapus bookmark giveaway" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Bookmark dihapus." })
  @ApiBadRequestResponse({ description: "UUID bookmark tidak valid." })
  @ApiNotFoundResponse({ description: "Bookmark tidak ditemukan atau dimiliki akun lain." })
  remove(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.bookmarks.remove(request.user.id, id);
  }
}

import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Req, UseGuards,
} from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse,
  ApiCreatedResponse, ApiGatewayTimeoutResponse, ApiNoContentResponse, ApiNotFoundResponse,
  ApiOkResponse, ApiOperation, ApiParam, ApiServiceUnavailableResponse, ApiTags,
  ApiTooManyRequestsResponse, ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import {
  CreateWishlistItemDto, UpdateWishlistItemDto, WishlistItemResponse, WishlistPriorityResponse,
} from "./wishlist.dto";
import { WishlistService } from "./wishlist.service";

@ApiTags("Wishlist")
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: "Sesi hilang, tidak valid, atau kedaluwarsa." })
@ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
@Controller("wishlist-items")
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Post()
  @ApiOperation({ summary: "Simpan game dari katalog ke Wishlist" })
  @ApiCreatedResponse({ type: WishlistItemResponse })
  @ApiBadRequestResponse({ description: "ID game atau catatan tidak valid." })
  @ApiNotFoundResponse({ description: "Game atau penawaran tidak tersedia." })
  @ApiConflictResponse({ description: "Game sudah tersimpan di akun ini." })
  @ApiBadGatewayResponse({ description: "Detail game gagal diambil dari CheapShark." })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateWishlistItemDto) {
    return this.wishlist.create(request.user.id, body.gameId, body.note);
  }

  @Post("ai/priorities")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Minta prioritas pembelian dari 10 game terbaru di Wishlist" })
  @ApiOkResponse({ type: WishlistPriorityResponse })
  @ApiBadRequestResponse({ description: "Wishlist kosong." })
  @ApiBadGatewayResponse({ description: "Groq gagal atau sarannya tidak valid." })
  @ApiServiceUnavailableResponse({ description: "Groq belum dikonfigurasi atau kuota provider habis." })
  @ApiGatewayTimeoutResponse({ description: "Groq melewati batas waktu." })
  priority(@Req() request: AuthenticatedRequest) {
    return this.wishlist.priority(request.user.id);
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Daftar item Wishlist akun" })
  @ApiOkResponse({ type: WishlistItemResponse, isArray: true })
  list(@Req() request: AuthenticatedRequest) {
    return this.wishlist.list(request.user.id);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Ambil detail item Wishlist" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: WishlistItemResponse })
  @ApiBadRequestResponse({ description: "UUID item tidak valid." })
  @ApiNotFoundResponse({ description: "Item tidak ditemukan atau dimiliki akun lain." })
  find(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.wishlist.find(request.user.id, id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Ubah catatan item Wishlist" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: WishlistItemResponse })
  @ApiBadRequestResponse({ description: "UUID item atau catatan tidak valid." })
  @ApiNotFoundResponse({ description: "Item tidak ditemukan atau dimiliki akun lain." })
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: UpdateWishlistItemDto,
  ) {
    return this.wishlist.update(request.user.id, id, body.note);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Hapus item dari Wishlist" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Item dihapus." })
  @ApiBadRequestResponse({ description: "UUID item tidak valid." })
  @ApiNotFoundResponse({ description: "Item tidak ditemukan atau dimiliki akun lain." })
  remove(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.wishlist.remove(request.user.id, id);
  }
}

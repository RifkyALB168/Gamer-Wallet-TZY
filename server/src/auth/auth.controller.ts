import { Body, Controller, Get, Header, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiOkResponse,
  ApiOperation, ApiTags, ApiTooManyRequestsResponse, ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { AuthSessionResponse, AuthUserResponse, LoginDto, RegisterDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { JwtAuthGuard, type AuthenticatedRequest } from "./jwt-auth.guard";

// Batas lebih ketat untuk endpoint kredensial: 10 percobaan per menit per IP.
const credentialLimit = { default: { limit: 10, ttl: 60_000 } };

@ApiTags("Auth")
@ApiTooManyRequestsResponse({ description: "Batas percobaan tercapai." })
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle(credentialLimit)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Daftar akun baru dan terbitkan access token" })
  @ApiCreatedResponse({ type: AuthSessionResponse })
  @ApiBadRequestResponse({ description: "Email atau password tidak valid." })
  @ApiConflictResponse({ description: "Email sudah terdaftar." })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body.email, body.password);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle(credentialLimit)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Masuk dengan email dan password" })
  @ApiOkResponse({ type: AuthSessionResponse })
  @ApiBadRequestResponse({ description: "Input tidak valid." })
  @ApiUnauthorizedResponse({ description: "Email atau password salah." })
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @Header("Cache-Control", "private, no-store")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Periksa sesi dan ambil ringkasan akun aktif" })
  @ApiOkResponse({ type: AuthUserResponse })
  @ApiUnauthorizedResponse({ description: "Token akses hilang, tidak valid, atau kedaluwarsa." })
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user.id);
  }
}

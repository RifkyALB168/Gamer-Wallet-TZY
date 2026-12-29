import { Body, Controller, Get, Header, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { LoginDto, RegisterDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { JwtAuthGuard, type AuthenticatedRequest } from "./jwt-auth.guard";

// Batas lebih ketat untuk endpoint kredensial: 10 percobaan per menit per IP.
const credentialLimit = { default: { limit: 10, ttl: 60_000 } };

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle(credentialLimit)
  @Header("Cache-Control", "no-store")
  register(@Body() body: RegisterDto) {
    return this.auth.register(body.email, body.password);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle(credentialLimit)
  @Header("Cache-Control", "no-store")
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @Header("Cache-Control", "private, no-store")
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user.id);
  }
}

import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import { CreateProfileDto, UpdateProfileDto } from "./profiles.dto";
import { ProfilesService } from "./profiles.service";

/**
 * Satu akun memiliki paling banyak satu profil, sehingga resource diakses lewat /profiles/me.
 * Identitas selalu diambil dari token, tidak pernah dari body atau path.
 */
@Controller("profiles")
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateProfileDto) {
    return this.profiles.create(request.user.id, body);
  }

  @Get("me")
  @Header("Cache-Control", "private, no-store")
  findMine(@Req() request: AuthenticatedRequest) {
    return this.profiles.findMine(request.user.id);
  }

  @Patch("me")
  updateMine(@Req() request: AuthenticatedRequest, @Body() body: UpdateProfileDto) {
    return this.profiles.updateMine(request.user.id, body);
  }

  @Delete("me")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeMine(@Req() request: AuthenticatedRequest) {
    return this.profiles.removeMine(request.user.id);
  }
}

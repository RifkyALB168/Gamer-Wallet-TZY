import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { AuthenticatedRequest } from "./jwt-auth.guard";

/**
 * Pakai setelah JwtAuthGuard: @UseGuards(JwtAuthGuard, AdminGuard).
 * Pengguna tanpa sesi mendapat 401, pengguna non-admin mendapat 403.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const { user } = context.switchToHttp().getRequest<Partial<AuthenticatedRequest>>();
    if (!user) throw new UnauthorizedException("Token akses wajib dikirim.");
    if (user.role !== "ADMIN") throw new ForbiddenException("Akses admin diperlukan.");
    return true;
  }
}

import { Module } from "@nestjs/common";
import { JwtModule, type JwtModuleOptions } from "@nestjs/jwt";
import { PrismaModule } from "../prisma/prisma.module";
import { AdminGuard } from "./admin.guard";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { JWT_AUDIENCE, JWT_ISSUER, accessTokenTtlSeconds } from "./jwt-config";

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      useFactory: (): JwtModuleOptions => {
        const secret = process.env.JWT_SECRET;
        if (!secret || Buffer.byteLength(secret) < 32) {
          throw new Error("JWT_SECRET wajib memiliki minimal 32 byte.");
        }
        const ttl = accessTokenTtlSeconds();
        return {
          secret,
          signOptions: { algorithm: "HS256", issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: ttl },
          verifyOptions: { algorithms: ["HS256"], issuer: JWT_ISSUER, audience: JWT_AUDIENCE, maxAge: ttl },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, AdminGuard],
  exports: [JwtModule, JwtAuthGuard, AdminGuard, PrismaModule],
})
export class AuthModule {}

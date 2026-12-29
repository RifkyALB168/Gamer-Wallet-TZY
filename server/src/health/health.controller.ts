import { Controller, Get, Header, ServiceUnavailableException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";

@Controller("health")
@SkipThrottle()
export class HealthController {
  constructor(private readonly db: PrismaService) {}

  /** Hanya mengembalikan status, tanpa versi, host, atau detail koneksi. */
  @Get()
  @Header("Cache-Control", "no-store")
  async check() {
    try {
      await this.db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Layanan belum siap.");
    }
    return { status: "ok" };
  }
}

import { Controller, Get, Header, ServiceUnavailableException } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiProperty, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";

class HealthStatusResponse {
  @ApiProperty({ example: "ok" })
  status!: string;
}

@ApiTags("Health")
@Controller("health")
@SkipThrottle()
export class HealthController {
  constructor(private readonly db: PrismaService) {}

  /** Hanya mengembalikan status, tanpa versi, host, atau detail koneksi. */
  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Periksa kesiapan layanan dan koneksi database" })
  @ApiOkResponse({ type: HealthStatusResponse })
  @ApiServiceUnavailableResponse({ description: "Database tidak dapat dihubungi." })
  async check() {
    try {
      await this.db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Layanan belum siap.");
    }
    return { status: "ok" };
  }
}

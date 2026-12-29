import { Controller, Get, Res } from "@nestjs/common";
import {
  ApiBadGatewayResponse, ApiGatewayTimeoutResponse, ApiOkResponse, ApiOperation, ApiTags,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { GiveawayResponse } from "./giveaways.dto";
import { GiveawaysService } from "./giveaways.service";

type HeaderResponse = { setHeader(name: string, value: string): void };

@ApiTags("Game Gratis")
@Controller("giveaways")
export class GiveawaysController {
  constructor(private readonly giveaways: GiveawaysService) {}

  @Get()
  @ApiOperation({ summary: "Daftar giveaway aktif dari GamerPower (publik, cache 10 menit)" })
  @ApiOkResponse({
    type: GiveawayResponse,
    isArray: true,
    headers: { "X-Feed-Cache": { description: "HIT, MISS, atau STALE.", schema: { type: "string" } } },
  })
  @ApiTooManyRequestsResponse({ description: "Batas permintaan tercapai." })
  @ApiBadGatewayResponse({ description: "GamerPower gagal dan cache lama tidak tersedia." })
  @ApiGatewayTimeoutResponse({ description: "GamerPower melewati batas waktu dan cache lama tidak tersedia." })
  async list(@Res({ passthrough: true }) response: HeaderResponse) {
    const { items, source } = await this.giveaways.getFeed();
    // Dipasang setelah feed berhasil supaya respons error tidak ikut di-cache.
    response.setHeader("Cache-Control", "public, max-age=60");
    response.setHeader("X-Feed-Cache", source);
    return items;
  }
}

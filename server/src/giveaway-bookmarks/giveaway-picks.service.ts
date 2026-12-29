import { BadGatewayException, BadRequestException, Injectable } from "@nestjs/common";
import { matchesFilter } from "../giveaways/giveaway-filter";
import { GiveawaysService } from "../giveaways/giveaways.service";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { GiveawayPicksDto, type GiveawayPickResponse } from "./giveaway-picks.dto";

const MAX_CANDIDATES = 12;

@Injectable()
export class GiveawayPicksService {
  constructor(
    private readonly db: PrismaService,
    private readonly giveaways: GiveawaysService,
    private readonly llm: LlmService,
  ) {}

  async pick(userId: string, filter: { platform?: string; type?: string }): Promise<GiveawayPickResponse[]> {
    const [active, handled] = await Promise.all([
      this.giveaways.listActive(),
      this.db.giveawayBookmark.findMany({
        where: { userId, status: { in: ["CLAIMED", "SKIPPED"] } },
        select: { giveawayId: true },
      }),
    ]);

    // Giveaway yang sudah diklaim atau dilewati tidak disarankan lagi.
    const handledIds = new Set(handled.map((bookmark) => bookmark.giveawayId));
    const candidates = active
      .filter((item) => !handledIds.has(item.id) && matchesFilter(item, filter))
      .slice(0, MAX_CANDIDATES);
    if (candidates.length === 0) {
      throw new BadRequestException("Tidak ada giveaway aktif yang cocok untuk disarankan.");
    }

    const { picks } = await this.llm.generate({
      userId,
      name: "giveaway_picks",
      instructions: "Pilih maksimal 3 giveaway berbeda yang paling layak diklaim. Pertimbangkan nilai USD, tipe, dan tanggal berakhir. Pakai id dari daftar dan jelaskan alasan tiap pilihan dalam satu kalimat bahasa Indonesia, maksimal 200 karakter, tanpa mengarang fakta di luar data.",
      data: candidates.map(({ id, title, type, platforms, worthUsd, description, endDate }) => ({
        id, title, type, platforms, worthUsd, description: description.slice(0, 120), endDate,
      })),
      schema: {
        type: "object",
        properties: {
          picks: {
            type: "array",
            items: {
              type: "object",
              properties: { id: { type: "integer" }, reason: { type: "string" } },
              required: ["id", "reason"],
              additionalProperties: false,
            },
          },
        },
        required: ["picks"],
        additionalProperties: false,
      },
      output: GiveawayPicksDto,
    });

    // Judul, harga, dan tautan selalu dari feed. LLM hanya menentukan id dan alasan.
    const seen = new Set<number>();
    return picks.map(({ id, reason }) => {
      const giveaway = candidates.find((item) => item.id === id);
      const trimmed = reason.trim();
      if (!giveaway || seen.has(id) || !trimmed) {
        throw new BadGatewayException("Saran tidak sesuai dengan giveaway aktif.");
      }
      seen.add(id);
      return { ...giveaway, reason: trimmed };
    });
  }
}

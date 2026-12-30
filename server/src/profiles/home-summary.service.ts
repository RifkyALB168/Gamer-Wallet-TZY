import { BadGatewayException, Injectable } from "@nestjs/common";
import { GiveawaysService } from "../giveaways/giveaways.service";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { HomeDealsService } from "./home-deals.service";
import { HomeSummaryLlmDto, type HomeSummaryResponse } from "./home-summary.dto";

const MAX_DEALS = 6;
const MAX_GIVEAWAYS = 6;

const HOME_SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    highlightedDealId: { type: ["string", "null"] },
    highlightedDealReason: { type: ["string", "null"] },
    highlightedGiveawayId: { type: ["integer", "null"] },
    highlightedGiveawayReason: { type: ["string", "null"] },
  },
  required: [
    "headline",
    "summary",
    "highlightedDealId",
    "highlightedDealReason",
    "highlightedGiveawayId",
    "highlightedGiveawayReason",
  ],
  additionalProperties: false,
};

@Injectable()
export class HomeSummaryService {
  constructor(
    private readonly db: PrismaService,
    private readonly homeDeals: HomeDealsService,
    private readonly giveaways: GiveawaysService,
    private readonly llm: LlmService,
  ) {}

  async summarize(userId: string): Promise<HomeSummaryResponse> {
    const [dealsResult, giveawaysResult, profile] = await Promise.all([
      this.homeDeals.listTopDeals().then(
        (items) => ({ ok: true as const, items }),
        () => ({ ok: false as const, items: [] }),
      ),
      this.giveaways.listActive().then(
        (items) => ({ ok: true as const, items }),
        () => ({ ok: false as const, items: [] }),
      ),
      // Hanya preferensi non-pribadi yang dibaca; email, nama, dan userId tidak dikirim ke LLM.
      this.db.playerProfile.findUnique({
        where: { userId },
        select: { preferredPlatforms: true, maxPriceIdr: true },
      }),
    ]);

    const deals = dealsResult.items.slice(0, MAX_DEALS);
    const giveaways = giveawaysResult.items.slice(0, MAX_GIVEAWAYS);

    if (deals.length === 0 && giveaways.length === 0) {
      throw new BadGatewayException("Data diskon dan giveaway Home belum tersedia untuk diringkas.");
    }

    const result = await this.llm.generate({
      userId,
      name: "home_summary",
      instructions:
        "Ringkas daftar diskon (deals) dan giveaway aktif (giveaways) untuk halaman Home dalam bahasa Indonesia yang ringkas dan faktual. " +
        "Tulis headline maksimal 120 karakter dan summary 2-3 kalimat maksimal 450 karakter. " +
        "Jika daftar deals tidak kosong, pilih satu dealId persis dari daftar pada highlightedDealId beserta alasan singkat pada highlightedDealReason; jika kosong isi keduanya null. " +
        "Jika daftar giveaways tidak kosong, pilih satu id persis dari daftar pada highlightedGiveawayId beserta alasan singkat pada highlightedGiveawayReason; jika kosong isi keduanya null. " +
        "Pertimbangkan preferences jika ada. Jangan mengarang angka, harga, judul, atau tautan di luar data.",
      data: {
        preferences: profile
          ? { preferredPlatforms: profile.preferredPlatforms, maxPriceIdr: profile.maxPriceIdr }
          : null,
        deals: deals.map(({ dealId, title, salePriceUsd, normalPriceUsd, savingsPercent }) => ({
          dealId, title, salePriceUsd, normalPriceUsd, savingsPercent,
        })),
        giveaways: giveaways.map(({ id, title, type, platforms, worthUsd, endDate }) => ({
          id, title, type, platforms, worthUsd, endDate,
        })),
      },
      schema: HOME_SUMMARY_SCHEMA,
      output: HomeSummaryLlmDto,
    });

    const headline = result.headline.trim();
    const summary = result.summary.trim();
    if (!headline || !summary) {
      throw new BadGatewayException("Ringkasan AI tidak valid.");
    }

    // Semua judul, harga, dan tautan diambil ulang dari data server; LLM hanya menentukan ID & alasan.
    let highlightedDeal: HomeSummaryResponse["highlightedDeal"] = null;
    if (result.highlightedDealId !== null) {
      const deal = deals.find((item) => item.dealId === result.highlightedDealId);
      const reason = result.highlightedDealReason?.trim();
      if (!deal || !reason) {
        throw new BadGatewayException("Deal sorotan AI tidak sesuai dengan data Home.");
      }
      highlightedDeal = { ...deal, reason };
    }

    let highlightedGiveaway: HomeSummaryResponse["highlightedGiveaway"] = null;
    if (result.highlightedGiveawayId !== null) {
      const giveaway = giveaways.find((item) => item.id === result.highlightedGiveawayId);
      const reason = result.highlightedGiveawayReason?.trim();
      if (!giveaway || !reason) {
        throw new BadGatewayException("Giveaway sorotan AI tidak sesuai dengan data Home.");
      }
      highlightedGiveaway = {
        id: giveaway.id,
        title: giveaway.title,
        type: giveaway.type,
        platforms: giveaway.platforms,
        worthUsd: giveaway.worthUsd,
        giveawayUrl: giveaway.giveawayUrl,
        endDate: giveaway.endDate,
        reason,
      };
    }

    return {
      headline,
      summary,
      highlightedDeal,
      highlightedGiveaway,
      sources: {
        dealsCount: deals.length,
        giveawaysCount: giveaways.length,
        dealsAvailable: dealsResult.ok,
        giveawaysAvailable: giveawaysResult.ok,
      },
    };
  }
}

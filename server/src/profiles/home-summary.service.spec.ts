import "reflect-metadata";
import { BadGatewayException, ServiceUnavailableException } from "@nestjs/common";
import type { GiveawayResponse } from "../giveaways/giveaways.dto";
import type { GiveawaysService } from "../giveaways/giveaways.service";
import type { LlmService } from "../llm/llm.service";
import type { PrismaService } from "../prisma/prisma.service";
import type { HomeDealSnapshot, HomeDealsService } from "./home-deals.service";
import { HomeSummaryService } from "./home-summary.service";

const USER_ID = "11111111-1111-4111-8111-111111111111";

const DEAL: HomeDealSnapshot = {
  dealId: "H9x123abc",
  gameId: "150036",
  title: "Portal 2",
  salePriceUsd: 1.99,
  normalPriceUsd: 9.99,
  savingsPercent: 80,
  dealUrl: "https://www.cheapshark.com/redirect?dealID=H9x123abc",
};

const GIVEAWAY: GiveawayResponse = {
  id: 609,
  title: "Game Gratis Demo",
  type: "Game",
  platforms: "PC, Steam",
  worthUsd: 19.99,
  description: "Gratis terbatas",
  thumbnailUrl: "https://www.gamerpower.com/offers/1/demo.jpg",
  giveawayUrl: "https://www.gamerpower.com/open/demo",
  endDate: new Date("2027-01-10T00:00:00Z"),
};

describe("HomeSummaryService", () => {
  let db: { playerProfile: { findUnique: jest.Mock } };
  let homeDeals: { listTopDeals: jest.Mock };
  let giveaways: { listActive: jest.Mock };
  let llm: { generate: jest.Mock };
  let service: HomeSummaryService;

  beforeEach(() => {
    db = {
      playerProfile: {
        findUnique: jest.fn().mockResolvedValue({
          preferredPlatforms: ["steam"],
          maxPriceIdr: 150_000,
        }),
      },
    };
    homeDeals = { listTopDeals: jest.fn().mockResolvedValue([DEAL]) };
    giveaways = { listActive: jest.fn().mockResolvedValue([GIVEAWAY]) };
    llm = {
      generate: jest.fn().mockResolvedValue({
        headline: "Sorotan Diskon & Giveaway Hari Ini",
        summary: "Portal 2 sedang diskon 80% dan ada Game Gratis Demo aktif di Steam.",
        highlightedDealId: DEAL.dealId,
        highlightedDealReason: "Diskon besar 80% di bawah 2 USD.",
        highlightedGiveawayId: GIVEAWAY.id,
        highlightedGiveawayReason: "Gratis di Steam senilai 19.99 USD.",
      }),
    };
    service = new HomeSummaryService(
      db as unknown as PrismaService,
      homeDeals as unknown as HomeDealsService,
      giveaways as unknown as GiveawaysService,
      llm as unknown as LlmService,
    );
  });

  it("menyusun ringkasan valid memakai data harga dan tautan dari server tanpa data pribadi", async () => {
    const result = await service.summarize(USER_ID);

    const llmCall = llm.generate.mock.calls[0][0];
    expect(llmCall.userId).toBe(USER_ID);
    expect(llmCall.name).toBe("home_summary");
    expect(JSON.stringify(llmCall.data)).not.toContain("@");
    expect(JSON.stringify(llmCall.data)).not.toContain(USER_ID);
    expect(llmCall.data.preferences).toEqual({ preferredPlatforms: ["steam"], maxPriceIdr: 150_000 });

    expect(result.headline).toBe("Sorotan Diskon & Giveaway Hari Ini");
    expect(result.highlightedDeal).toEqual({
      ...DEAL,
      reason: "Diskon besar 80% di bawah 2 USD.",
    });
    expect(result.highlightedGiveaway).toEqual({
      id: GIVEAWAY.id,
      title: GIVEAWAY.title,
      type: GIVEAWAY.type,
      platforms: GIVEAWAY.platforms,
      worthUsd: GIVEAWAY.worthUsd,
      giveawayUrl: GIVEAWAY.giveawayUrl,
      endDate: GIVEAWAY.endDate,
      reason: "Gratis di Steam senilai 19.99 USD.",
    });
    expect(result.sources).toEqual({
      dealsCount: 1,
      giveawaysCount: 1,
      dealsAvailable: true,
      giveawaysAvailable: true,
    });
  });

  it("tetap meringkas jika salah satu feed gagal dan akun belum punya profil", async () => {
    db.playerProfile.findUnique.mockResolvedValue(null);
    homeDeals.listTopDeals.mockRejectedValue(new BadGatewayException("CheapShark gagal"));
    llm.generate.mockResolvedValue({
      headline: "Sorotan Giveaway Aktif",
      summary: "Feed diskon sedang tidak tersedia, namun ada giveaway Steam yang bisa diklaim.",
      highlightedDealId: null,
      highlightedDealReason: null,
      highlightedGiveawayId: GIVEAWAY.id,
      highlightedGiveawayReason: "Layak diklaim hari ini.",
    });

    const result = await service.summarize(USER_ID);
    expect(result.highlightedDeal).toBeNull();
    expect(result.highlightedGiveaway?.id).toBe(GIVEAWAY.id);
    expect(result.sources).toEqual({
      dealsCount: 0,
      giveawaysCount: 1,
      dealsAvailable: false,
      giveawaysAvailable: true,
    });
  });

  it("menolak dealId di luar kandidat server dengan 502", async () => {
    llm.generate.mockResolvedValue({
      headline: "Sorotan",
      summary: "Ringkasan dengan ID deal palsu.",
      highlightedDealId: "DEAL_PALSU_999",
      highlightedDealReason: "Alasan palsu.",
      highlightedGiveawayId: null,
      highlightedGiveawayReason: null,
    });

    await expect(service.summarize(USER_ID)).rejects.toBeInstanceOf(BadGatewayException);
  });

  it("menolak giveawayId di luar kandidat server dengan 502", async () => {
    llm.generate.mockResolvedValue({
      headline: "Sorotan",
      summary: "Ringkasan dengan ID giveaway palsu.",
      highlightedDealId: null,
      highlightedDealReason: null,
      highlightedGiveawayId: 999999,
      highlightedGiveawayReason: "Alasan palsu.",
    });

    await expect(service.summarize(USER_ID)).rejects.toBeInstanceOf(BadGatewayException);
  });

  it("mengembalikan 502 saat kedua feed Home gagal tanpa memanggil LLM", async () => {
    homeDeals.listTopDeals.mockRejectedValue(new Error("down"));
    giveaways.listActive.mockRejectedValue(new Error("down"));

    await expect(service.summarize(USER_ID)).rejects.toBeInstanceOf(BadGatewayException);
    expect(llm.generate).not.toHaveBeenCalled();
  });

  it("meneruskan kegagalan provider LLM (misal 503)", async () => {
    llm.generate.mockRejectedValue(new ServiceUnavailableException("Bantuan AI belum dikonfigurasi."));
    await expect(service.summarize(USER_ID)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

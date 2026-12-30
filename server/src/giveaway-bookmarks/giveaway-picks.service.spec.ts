import "reflect-metadata";
import { BadGatewayException, GatewayTimeoutException } from "@nestjs/common";
import { GiveawaysService } from "../giveaways/giveaways.service";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { GiveawayPicksService } from "./giveaway-picks.service";

describe("GiveawayPicksService", () => {
  const giveaway = (id: number, platforms = "PC, Steam") => ({
    id, title: `Game ${id}`, type: "Game", platforms, worthUsd: 9.99, description: "x".repeat(300),
    thumbnailUrl: null, giveawayUrl: `https://www.gamerpower.com/open/${id}`, endDate: null,
  });
  const findMany = jest.fn();
  const listActive = jest.fn();
  const generate = jest.fn();
  const service = new GiveawayPicksService(
    { giveawayBookmark: { findMany } } as unknown as PrismaService,
    { listActive } as unknown as GiveawaysService,
    { generate } as unknown as LlmService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    findMany.mockResolvedValue([]);
  });

  it("mengirim kandidat sesuai platform tanpa yang sudah diklaim atau dilewati", async () => {
    listActive.mockResolvedValue([giveaway(1), giveaway(2), giveaway(3, "Android")]);
    findMany.mockResolvedValue([{ giveawayId: 2 }]);
    generate.mockResolvedValue({ picks: [{ id: 1, reason: "  Nilainya tinggi.  " }] });

    await expect(service.pick("pemilik", { platform: "steam" })).resolves.toEqual([
      { ...giveaway(1), reason: "Nilainya tinggi." },
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: "pemilik", status: { in: ["CLAIMED", "SKIPPED"] } },
      select: { giveawayId: true },
    });
    const { data } = generate.mock.calls[0][0];
    expect(data.map((item: { id: number }) => item.id)).toEqual([1]);
    expect(data[0].description).toHaveLength(120);
    expect(data[0]).not.toHaveProperty("giveawayUrl");
  });

  it("membatasi 12 kandidat dan tetap di bawah batas input LLM", async () => {
    listActive.mockResolvedValue(Array.from({ length: 30 }, (_, index) => ({
      ...giveaway(index + 1), title: "t".repeat(255), platforms: "p".repeat(255), type: "y".repeat(50),
    })));
    generate.mockResolvedValue({ picks: [{ id: 1, reason: "Bagus." }] });

    await service.pick("pemilik", {});
    const { data } = generate.mock.calls[0][0];
    expect(data).toHaveLength(12);
    expect(JSON.stringify(data).length).toBeLessThan(12000);
  });

  it("melewati Groq jika tidak ada kandidat", async () => {
    listActive.mockResolvedValue([giveaway(1)]);
    await expect(service.pick("pemilik", { platform: "android" })).rejects.toMatchObject({ status: 400 });
    expect(generate).not.toHaveBeenCalled();
  });

  it("menolak ID di luar kandidat, ID ganda, dan alasan kosong", async () => {
    listActive.mockResolvedValue([giveaway(1)]);
    for (const picks of [
      [{ id: 99, reason: "Bagus." }],
      [{ id: 1, reason: "Bagus." }, { id: 1, reason: "Bagus." }],
      [{ id: 1, reason: "   " }],
    ]) {
      generate.mockResolvedValueOnce({ picks });
      await expect(service.pick("pemilik", {})).rejects.toMatchObject({ status: 502 });
    }
  });

  it("meneruskan kegagalan GamerPower dan Groq", async () => {
    listActive.mockRejectedValueOnce(new BadGatewayException()).mockResolvedValue([giveaway(1)]);
    generate.mockRejectedValue(new GatewayTimeoutException());

    await expect(service.pick("pemilik", {})).rejects.toMatchObject({ status: 502 });
    expect(generate).not.toHaveBeenCalled();
    await expect(service.pick("pemilik", {})).rejects.toMatchObject({ status: 504 });
  });
});

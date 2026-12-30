import "reflect-metadata";
import { BadGatewayException } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { Prisma } from "../generated/prisma/client";
import { GiveawaysService } from "../giveaways/giveaways.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateGiveawayBookmarkDto, UpdateGiveawayBookmarkDto } from "./giveaway-bookmarks.dto";
import { GiveawayBookmarksService } from "./giveaway-bookmarks.service";

describe("GiveawayBookmarksService", () => {
  const snapshot = {
    title: "Game Demo Giveaway", type: "Game", platforms: "PC, Steam", worthUsd: 14.99,
    thumbnailUrl: null, giveawayUrl: "https://www.gamerpower.com/open/demo", endDate: null,
  };
  const saved = {
    ...snapshot, id: "bookmark-demo", userId: "pemilik", giveawayId: 609, status: "SAVED",
    worthUsd: new Prisma.Decimal(14.99), createdAt: new Date(0), updatedAt: new Date(0),
  };
  const query = {
    findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn(),
  };
  const listActive = jest.fn();
  const bookmarks = new GiveawayBookmarksService(
    { giveawayBookmark: query } as unknown as PrismaService,
    { listActive } as unknown as GiveawaysService,
  );
  const prismaError = (code: string) =>
    new Prisma.PrismaClientKnownRequestError("uji", { code, clientVersion: "uji" });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("menyimpan data dari feed dan mengirim bookmark tanpa userId", async () => {
    query.findUnique.mockResolvedValue(null);
    listActive.mockResolvedValue([{ id: 609, description: "Demo", ...snapshot }]);
    query.create.mockResolvedValue(saved);

    const bookmark = await bookmarks.create("pemilik", 609);

    expect(query.create).toHaveBeenCalledWith({
      data: { userId: "pemilik", giveawayId: 609, ...snapshot },
    });
    expect(bookmark.worthUsd).toBe(14.99);
    expect(bookmark).not.toHaveProperty("userId");
  });

  it("menolak duplikasi, termasuk saat penambahan bersamaan", async () => {
    query.findUnique.mockResolvedValueOnce({ id: saved.id }).mockResolvedValueOnce(null);
    listActive.mockResolvedValue([{ id: 609, ...snapshot }]);
    query.create.mockRejectedValue(prismaError("P2002"));

    await expect(bookmarks.create("pemilik", 609)).rejects.toMatchObject({ status: 409 });
    expect(listActive).not.toHaveBeenCalled();
    await expect(bookmarks.create("pemilik", 609)).rejects.toMatchObject({ status: 409 });
  });

  it("tidak menyimpan giveaway di luar feed atau saat GamerPower gagal", async () => {
    query.findUnique.mockResolvedValue(null);
    listActive.mockResolvedValueOnce([]).mockRejectedValueOnce(new BadGatewayException());

    await expect(bookmarks.create("pemilik", 609)).rejects.toMatchObject({ status: 404 });
    await expect(bookmarks.create("pemilik", 609)).rejects.toMatchObject({ status: 502 });
    expect(query.create).not.toHaveBeenCalled();
  });

  it("membatasi daftar, baca, ubah, dan hapus berdasarkan pemilik", async () => {
    query.findMany.mockResolvedValue([]);
    query.findUnique.mockResolvedValue(null);
    query.update.mockRejectedValue(prismaError("P2025"));
    query.delete.mockRejectedValue(prismaError("P2025"));

    const where = { id: saved.id, userId: "akun-lain" };
    await expect(bookmarks.list(where.userId)).resolves.toEqual([]);
    await expect(bookmarks.find(where.userId, where.id)).rejects.toMatchObject({ status: 404 });
    await expect(bookmarks.update(where.userId, where.id, "CLAIMED")).rejects.toMatchObject({ status: 404 });
    await expect(bookmarks.remove(where.userId, where.id)).rejects.toMatchObject({ status: 404 });
    expect(query.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: where.userId } }));
    expect(query.findUnique).toHaveBeenCalledWith({ where });
    expect(query.update).toHaveBeenCalledWith({ where, data: { status: "CLAIMED" } });
    expect(query.delete).toHaveBeenCalledWith({ where });
  });

  it("memvalidasi ID giveaway dan status", async () => {
    const errors = (dto: new () => object, value: object) => validate(plainToInstance(dto, value));

    await expect(errors(CreateGiveawayBookmarkDto, { giveawayId: 609 })).resolves.toHaveLength(0);
    for (const giveawayId of [undefined, "609", 0, 1.5, 2147483648]) {
      await expect(errors(CreateGiveawayBookmarkDto, { giveawayId })).resolves.toHaveLength(1);
    }
    await expect(errors(UpdateGiveawayBookmarkDto, { status: "CLAIMED" })).resolves.toHaveLength(0);
    await expect(errors(UpdateGiveawayBookmarkDto, { status: "DONE" })).resolves.toHaveLength(1);
  });
});

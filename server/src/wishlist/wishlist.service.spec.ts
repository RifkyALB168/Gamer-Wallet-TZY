import "reflect-metadata";
import { GatewayTimeoutException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { CheapSharkService } from "./cheapshark.service";
import { WishlistService } from "./wishlist.service";

describe("WishlistService", () => {
  const game = { title: "Game Demo", priceUsd: 14.99, coverUrl: null };
  const saved = {
    ...game, id: "item-demo", userId: "pemilik", gameId: "150036",
    note: "Catatan pribadi", priceUsd: new Prisma.Decimal(game.priceUsd),
    createdAt: new Date(0), updatedAt: new Date(0),
  };
  const query = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const getGameSnapshot = jest.fn();
  const generate = jest.fn();
  const wishlist = new WishlistService(
    { wishlistItem: query } as unknown as PrismaService,
    { getGameSnapshot } as unknown as CheapSharkService,
    { generate } as unknown as LlmService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("menyimpan harga dari katalog dan mengirim item tanpa userId", async () => {
    query.findUnique.mockResolvedValue(null);
    getGameSnapshot.mockResolvedValue(game);
    query.create.mockResolvedValue(saved);

    const item = await wishlist.create("pemilik", saved.gameId, saved.note);

    expect(getGameSnapshot).toHaveBeenCalledWith(saved.gameId);
    expect(query.create).toHaveBeenCalledWith({
      data: { ...game, userId: "pemilik", gameId: saved.gameId, note: saved.note },
    });
    expect(item.priceUsd).toBe(14.99);
    expect(item).not.toHaveProperty("userId");
  });

  it("menolak duplikasi tanpa mengambil harga dari katalog lagi", async () => {
    query.findUnique.mockResolvedValue({ id: saved.id });

    await expect(wishlist.create("pemilik", saved.gameId)).rejects.toMatchObject({ status: 409 });
    expect(query.findUnique).toHaveBeenCalledWith({
      where: { userId_gameId: { gameId: saved.gameId, userId: "pemilik" } },
      select: { id: true },
    });
    expect(getGameSnapshot).not.toHaveBeenCalled();
  });

  it("mengembalikan 409 jika database mendeteksi duplikasi saat penambahan bersamaan", async () => {
    query.findUnique.mockResolvedValue(null);
    getGameSnapshot.mockResolvedValue(game);
    query.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("Duplikat", {
      code: "P2002", clientVersion: "uji",
    }));

    await expect(wishlist.create("pemilik", saved.gameId)).rejects.toMatchObject({ status: 409 });
  });

  it("membatasi baca, edit, dan hapus berdasarkan pemilik", async () => {
    const notFound = new Prisma.PrismaClientKnownRequestError("Item tidak ditemukan", {
      code: "P2025", clientVersion: "uji",
    });
    query.findUnique.mockResolvedValue(null);
    query.update.mockRejectedValue(notFound);
    query.delete.mockRejectedValue(notFound);

    const where = { id: saved.id, userId: "akun-lain" };
    await expect(wishlist.find(where.userId, where.id)).rejects.toMatchObject({ status: 404 });
    await expect(wishlist.update(where.userId, where.id, "")).rejects.toMatchObject({ status: 404 });
    await expect(wishlist.remove(where.userId, where.id)).rejects.toMatchObject({ status: 404 });
    expect(query.findUnique).toHaveBeenCalledWith({ where });
    expect(query.update).toHaveBeenCalledWith({ where, data: { note: "" } });
    expect(query.delete).toHaveBeenCalledWith({ where });
  });

  it("mengirim maksimal 10 kandidat milik akun tanpa catatan dan memakai harga tersimpan", async () => {
    query.findMany.mockResolvedValue([{
      gameId: saved.gameId, title: saved.title, priceUsd: saved.priceUsd,
    }]);
    generate.mockResolvedValue({ gameId: saved.gameId, reason: "  Harga terjangkau.  " });

    await expect(wishlist.priority("pemilik")).resolves.toEqual({
      gameId: saved.gameId, title: saved.title, priceUsd: 14.99, reason: "Harga terjangkau.",
    });
    expect(query.findMany).toHaveBeenCalledWith({
      where: { userId: "pemilik" },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 10,
      select: { gameId: true, title: true, priceUsd: true },
    });
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      data: [{ gameId: saved.gameId, title: saved.title, priceUsd: 14.99 }],
    }));
  });

  it("melewati Groq jika Wishlist kosong", async () => {
    query.findMany.mockResolvedValue([]);
    await expect(wishlist.priority("pemilik")).rejects.toMatchObject({ status: 400 });
    expect(generate).not.toHaveBeenCalled();
  });

  it("menolak ID game di luar kandidat dan meneruskan timeout Groq", async () => {
    query.findMany.mockResolvedValue([{ gameId: saved.gameId, title: saved.title, priceUsd: saved.priceUsd }]);
    generate
      .mockResolvedValueOnce({ gameId: "420", reason: "Harga terjangkau." })
      .mockRejectedValueOnce(new GatewayTimeoutException());

    await expect(wishlist.priority("pemilik")).rejects.toMatchObject({ status: 502 });
    await expect(wishlist.priority("pemilik")).rejects.toMatchObject({ status: 504 });
  });
});

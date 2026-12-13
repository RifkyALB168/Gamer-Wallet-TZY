import {
  BadGatewayException, BadRequestException, ConflictException, Injectable,
  NotFoundException, UnauthorizedException,
} from "@nestjs/common";
import { Prisma, type WishlistItem } from "../generated/prisma/client";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { CheapSharkService } from "./cheapshark.service";
import { WishlistPriorityDto } from "./wishlist.dto";

function serializeItem({ userId: _userId, priceUsd, ...item }: WishlistItem) {
  return { ...item, priceUsd: priceUsd.toNumber() };
}

@Injectable()
export class WishlistService {
  constructor(
    private readonly db: PrismaService,
    private readonly catalog: CheapSharkService,
    private readonly llm: LlmService,
  ) {}

  async priority(userId: string) {
    // shortcut: MVP menilai 10 game terbaru; perluas saat pengguna perlu memilih kandidat sendiri.
    const items = await this.db.wishlistItem.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 10,
      select: { gameId: true, title: true, priceUsd: true },
    });
    if (items.length === 0) throw new BadRequestException("Wishlist masih kosong.");

    const games = items.map((item) => ({ ...item, priceUsd: item.priceUsd.toNumber() }));
    const answer = await this.llm.generate({
      userId,
      name: "wishlist_priority",
      instructions: "Pilih satu game yang sebaiknya dibeli dulu berdasarkan harga USD tersimpan. Utamakan opsi terjangkau. Pakai gameId dari daftar dan jelaskan alasannya dalam satu kalimat bahasa Indonesia tanpa mengarang diskon atau harga terbaru.",
      data: games,
      schema: {
        type: "object",
        properties: { gameId: { type: "string" }, reason: { type: "string" } },
        required: ["gameId", "reason"],
        additionalProperties: false,
      },
      output: WishlistPriorityDto,
    });

    const game = games.find((item) => item.gameId === answer.gameId);
    const reason = answer.reason.trim();
    if (!game || !reason) throw new BadGatewayException("Saran tidak sesuai dengan Wishlist.");
    return { ...game, reason };
  }

  async create(userId: string, gameId: string, note = "") {
    const key = { userId, gameId };
    const existing = await this.db.wishlistItem.findUnique({
      where: { userId_gameId: key },
      select: { id: true },
    });
    if (existing) throw new ConflictException("Game sudah ada di wishlist.");

    const game = await this.catalog.getGameSnapshot(gameId);
    try {
      const item = await this.db.wishlistItem.create({ data: { ...key, ...game, note } });
      return serializeItem(item);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") throw new ConflictException("Game sudah ada di wishlist.");
        if (error.code === "P2003") throw new UnauthorizedException("Akun tidak ditemukan.");
      }
      throw error;
    }
  }

  async list(userId: string) {
    const items = await this.db.wishlistItem.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return items.map(serializeItem);
  }

  async find(userId: string, id: string) {
    const item = await this.db.wishlistItem.findUnique({ where: { id, userId } });
    if (!item) throw new NotFoundException("Item wishlist tidak ditemukan.");
    return serializeItem(item);
  }

  async update(userId: string, id: string, note: string) {
    const item = await this.db.wishlistItem.update({
      where: { id, userId },
      data: { note },
    }).catch(this.handleMissing);
    return serializeItem(item);
  }

  async remove(userId: string, id: string) {
    await this.db.wishlistItem.delete({ where: { id, userId } }).catch(this.handleMissing);
  }

  private handleMissing(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundException("Item wishlist tidak ditemukan.");
    }
    throw error;
  }
}

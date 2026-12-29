import {
  ConflictException, Injectable, NotFoundException, UnauthorizedException,
} from "@nestjs/common";
import { Prisma, type GiveawayBookmark } from "../generated/prisma/client";
import { GiveawaysService } from "../giveaways/giveaways.service";
import { PrismaService } from "../prisma/prisma.service";
import type { BookmarkStatus } from "./giveaway-bookmarks.dto";

function serializeBookmark({ userId: _userId, worthUsd, ...bookmark }: GiveawayBookmark) {
  return { ...bookmark, worthUsd: worthUsd?.toNumber() ?? null };
}

@Injectable()
export class GiveawayBookmarksService {
  constructor(
    private readonly db: PrismaService,
    private readonly giveaways: GiveawaysService,
  ) {}

  async create(userId: string, giveawayId: number) {
    const key = { userId, giveawayId };
    const existing = await this.db.giveawayBookmark.findUnique({
      where: { userId_giveawayId: key },
      select: { id: true },
    });
    if (existing) throw new ConflictException("Giveaway sudah disimpan.");

    // Data diambil dari feed server, bukan dari body, supaya judul dan tautan tidak bisa dipalsukan.
    const giveaway = (await this.giveaways.listActive()).find((item) => item.id === giveawayId);
    if (!giveaway) throw new NotFoundException("Giveaway tidak ditemukan atau sudah berakhir.");

    const { title, type, platforms, worthUsd, thumbnailUrl, giveawayUrl, endDate } = giveaway;
    try {
      const bookmark = await this.db.giveawayBookmark.create({
        data: { ...key, title, type, platforms, worthUsd, thumbnailUrl, giveawayUrl, endDate },
      });
      return serializeBookmark(bookmark);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") throw new ConflictException("Giveaway sudah disimpan.");
        if (error.code === "P2003") throw new UnauthorizedException("Akun tidak ditemukan.");
      }
      throw error;
    }
  }

  async list(userId: string) {
    const bookmarks = await this.db.giveawayBookmark.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return bookmarks.map(serializeBookmark);
  }

  async find(userId: string, id: string) {
    const bookmark = await this.db.giveawayBookmark.findUnique({ where: { id, userId } });
    if (!bookmark) throw new NotFoundException("Bookmark giveaway tidak ditemukan.");
    return serializeBookmark(bookmark);
  }

  async update(userId: string, id: string, status: BookmarkStatus) {
    const bookmark = await this.db.giveawayBookmark.update({
      where: { id, userId },
      data: { status },
    }).catch(this.handleMissing);
    return serializeBookmark(bookmark);
  }

  async remove(userId: string, id: string) {
    await this.db.giveawayBookmark.delete({ where: { id, userId } }).catch(this.handleMissing);
  }

  private handleMissing(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundException("Bookmark giveaway tidak ditemukan.");
    }
    throw error;
  }
}

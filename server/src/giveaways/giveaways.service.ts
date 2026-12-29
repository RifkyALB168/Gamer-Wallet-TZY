import {
  BadGatewayException, GatewayTimeoutException, HttpException, Injectable, Logger,
} from "@nestjs/common";
import type { GiveawayResponse } from "./giveaways.dto";

const GAMERPOWER_URL = "https://www.gamerpower.com/api/giveaways?sort-by=date";
const TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 10 * 60 * 1000;
// Saat GamerPower gagal, data lama masih dipakai sampai satu jam sejak diambil.
const MAX_STALE_MS = 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 60 * 1000;

export type FeedSource = "HIT" | "MISS" | "STALE";
type Cache = { items: GiveawayResponse[]; fetchedAt: number; refreshAt: number };

function text(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function gamerPowerUrl(value: unknown) {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const url = new URL(value);
  const trusted = url.hostname === "gamerpower.com" || url.hostname.endsWith(".gamerpower.com");
  return url.protocol === "https:" && trusted && !url.username && !url.password ? url.href : null;
}

function parseWorth(value: unknown) {
  const match = typeof value === "string" ? value.match(/^\$(\d{1,6}(?:\.\d{1,2})?)$/) : null;
  return match && Number(match[1]) > 0 ? Number(match[1]) : null;
}

// GamerPower mengirim "YYYY-MM-DD HH:mm:ss" tanpa zona waktu; diperlakukan sebagai UTC.
function parseEndDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? null : date;
}

function toGiveaway(value: unknown): GiveawayResponse[] {
  if (!value || typeof value !== "object") return [];
  const item = value as Record<string, unknown>;
  const title = text(item.title, 255);
  const giveawayUrl = gamerPowerUrl(item.open_giveaway_url) ?? gamerPowerUrl(item.gamerpower_url);
  const id = item.id;

  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1 || !title || !giveawayUrl) return [];
  if (text(item.status, 20).toLowerCase() !== "active") return [];

  return [{
    id,
    title,
    type: text(item.type, 50) || "Giveaway",
    platforms: text(item.platforms, 255),
    worthUsd: parseWorth(item.worth),
    description: text(item.description, 1000),
    thumbnailUrl: gamerPowerUrl(item.thumbnail),
    giveawayUrl,
    endDate: parseEndDate(item.end_date),
  }];
}

@Injectable()
export class GiveawaysService {
  private readonly logger = new Logger(GiveawaysService.name);
  // Cache ada di memori: kosong saat server restart dan tidak dibagi antar instance.
  private cache: Cache | null = null;
  private inflight: Promise<FeedSource> | null = null;

  async listActive() {
    return (await this.getFeed()).items;
  }

  async getFeed(): Promise<{ items: GiveawayResponse[]; source: FeedSource }> {
    let source: FeedSource = "HIT";
    if (!this.cache || this.cache.refreshAt <= Date.now()) {
      // Permintaan bersamaan menunggu satu panggilan GamerPower yang sama.
      this.inflight ??= this.refresh().finally(() => { this.inflight = null; });
      source = await this.inflight;
    }

    // Status "Active" dari GamerPower kadang tertinggal, jadi tanggal berakhir ikut diperiksa.
    const now = Date.now();
    const items = (this.cache?.items ?? []).filter(({ endDate }) => !endDate || endDate.getTime() > now);
    return { items, source };
  }

  private async refresh(): Promise<FeedSource> {
    try {
      const items = await this.fetchGiveaways();
      const now = Date.now();
      this.cache = { items, fetchedAt: now, refreshAt: now + CACHE_TTL_MS };
      return "MISS";
    } catch (error) {
      const now = Date.now();
      if (!this.cache || now - this.cache.fetchedAt > MAX_STALE_MS) throw error;
      this.logger.warn("GamerPower gagal, feed memakai data cache lama.");
      this.cache.refreshAt = now + RETRY_AFTER_FAILURE_MS;
      return "STALE";
    }
  }

  private async fetchGiveaways() {
    try {
      const response = await fetch(GAMERPOWER_URL, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Accept: "application/json", "User-Agent": "GamerWalletTZY/1.0" },
      });
      if (!response.ok) throw new BadGatewayException("GamerPower gagal memuat giveaway.");
      // GamerPower membalas 201 dengan object saat tidak ada giveaway aktif.
      if (response.status === 201) return [];

      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new BadGatewayException("Respons GamerPower tidak valid.");
      return data.flatMap(toGiveaway);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if ((error as { name?: string } | null)?.name === "TimeoutError") {
        throw new GatewayTimeoutException("GamerPower terlalu lama merespons.");
      }
      throw new BadGatewayException("GamerPower tidak dapat dihubungi.");
    }
  }
}

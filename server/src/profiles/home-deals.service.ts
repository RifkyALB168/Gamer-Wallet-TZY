import {
  BadGatewayException, GatewayTimeoutException, HttpException, Injectable, Logger,
} from "@nestjs/common";

const CHEAPSHARK_DEALS_URL =
  "https://www.cheapshark.com/api/1.0/deals?pageSize=8&sortBy=Deal%20Rating&onSale=1";
const TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_STALE_MS = 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 60 * 1000;

export type HomeDealSnapshot = {
  dealId: string;
  gameId: string;
  title: string;
  salePriceUsd: number;
  normalPriceUsd: number;
  savingsPercent: number;
  dealUrl: string;
};

export type DealsCacheStatus = "HIT" | "MISS" | "STALE";
type Cache = { items: HomeDealSnapshot[]; fetchedAt: number; refreshAt: number };

function parsePrice(value: unknown) {
  if (typeof value !== "string" || !/^\d{1,6}(?:\.\d{1,2})?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function toHomeDeal(value: unknown): HomeDealSnapshot[] {
  if (!value || typeof value !== "object") return [];
  const item = value as Record<string, unknown>;
  const dealId = typeof item.dealID === "string" ? item.dealID.trim() : "";
  const gameId = typeof item.gameID === "string" ? item.gameID.trim() : "";
  const title = typeof item.title === "string" ? item.title.trim().slice(0, 255) : "";
  const salePriceUsd = parsePrice(item.salePrice);
  const normalPriceUsd = parsePrice(item.normalPrice);
  const rawSavings = Number(item.savings);

  if (!dealId || !/^[A-Za-z0-9%_-]{4,120}$/.test(dealId)) return [];
  if (!/^\d{1,16}$/.test(gameId) || !title) return [];
  if (salePriceUsd === null || normalPriceUsd === null) return [];

  const savingsPercent = Number.isFinite(rawSavings)
    ? Math.max(0, Math.min(100, Math.round(rawSavings)))
    : 0;

  return [{
    dealId,
    gameId,
    title,
    salePriceUsd,
    normalPriceUsd,
    savingsPercent,
    // CheapShark sudah mengirim dealID dalam bentuk URL-encoded (mis. %3D), jadi jangan encode ulang.
    dealUrl: `https://www.cheapshark.com/redirect?dealID=${dealId}`,
  }];
}

@Injectable()
export class HomeDealsService {
  private readonly logger = new Logger(HomeDealsService.name);
  private cache: Cache | null = null;
  private inflight: Promise<DealsCacheStatus> | null = null;

  async listTopDeals() {
    return (await this.getDeals()).items;
  }

  async getDeals(): Promise<{ items: HomeDealSnapshot[]; source: DealsCacheStatus }> {
    let source: DealsCacheStatus = "HIT";
    if (!this.cache || this.cache.refreshAt <= Date.now()) {
      this.inflight ??= this.refresh().finally(() => { this.inflight = null; });
      source = await this.inflight;
    }
    return { items: this.cache?.items ?? [], source };
  }

  private async refresh(): Promise<DealsCacheStatus> {
    try {
      const items = await this.fetchDeals();
      const now = Date.now();
      this.cache = { items, fetchedAt: now, refreshAt: now + CACHE_TTL_MS };
      return "MISS";
    } catch (error) {
      const now = Date.now();
      if (!this.cache || now - this.cache.fetchedAt > MAX_STALE_MS) throw error;
      this.logger.warn("CheapShark gagal, ringkasan Home memakai cache deal lama.");
      this.cache.refreshAt = now + RETRY_AFTER_FAILURE_MS;
      return "STALE";
    }
  }

  private async fetchDeals() {
    try {
      const response = await fetch(CHEAPSHARK_DEALS_URL, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Accept: "application/json", "User-Agent": "GamerWalletTZY/1.0" },
      });
      if (!response.ok) throw new BadGatewayException("CheapShark gagal memuat daftar diskon.");

      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new BadGatewayException("Respons daftar diskon tidak valid.");
      return data.flatMap(toHomeDeal);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if ((error as { name?: string } | null)?.name === "TimeoutError") {
        throw new GatewayTimeoutException("CheapShark terlalu lama merespons.");
      }
      throw new BadGatewayException("CheapShark tidak dapat dihubungi.");
    }
  }
}

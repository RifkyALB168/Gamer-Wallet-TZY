import "reflect-metadata";
import { BadGatewayException, GatewayTimeoutException, Logger } from "@nestjs/common";
import { HomeDealsService } from "./home-deals.service";

const SAMPLE_DEALS = [
  {
    dealID: "H9x123abc%3D",
    gameID: "150036",
    title: "Portal 2",
    salePrice: "1.99",
    normalPrice: "9.99",
    savings: "80.08",
  },
  {
    dealID: "bad",
    gameID: "tidak-valid",
    title: "Harus diabaikan",
    salePrice: "1.00",
    normalPrice: "5.00",
    savings: "80",
  },
];

describe("HomeDealsService", () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let service: HomeDealsService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-31T00:00:00Z"));
    fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(SAMPLE_DEALS));
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
    service = new HomeDealsService();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("mengambil deal valid dari CheapShark dan memakai cache pada panggilan berikutnya", async () => {
    const first = await service.getDeals();
    const second = await service.getDeals();

    expect(first.source).toBe("MISS");
    expect(second.source).toBe("HIT");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.items).toEqual([
      {
        dealId: "H9x123abc%3D",
        gameId: "150036",
        title: "Portal 2",
        salePriceUsd: 1.99,
        normalPriceUsd: 9.99,
        savingsPercent: 80,
        dealUrl: "https://www.cheapshark.com/redirect?dealID=H9x123abc%3D",
      },
    ]);
  });

  it("memakai data cache lama (STALE) saat CheapShark gagal sesudah TTL habis", async () => {
    await service.getDeals();
    jest.advanceTimersByTime(11 * 60 * 1000);
    fetchMock.mockRejectedValueOnce(new Error("network down"));

    const stale = await service.getDeals();
    expect(stale.source).toBe("STALE");
    expect(stale.items).toHaveLength(1);
  });

  it("mengembalikan 502 saat CheapShark gagal tanpa cache", async () => {
    fetchMock.mockResolvedValueOnce(new Response("error", { status: 500 }));
    await expect(service.listTopDeals()).rejects.toBeInstanceOf(BadGatewayException);
  });

  it("mengembalikan 504 saat CheapShark timeout tanpa cache", async () => {
    const timeoutError = Object.assign(new Error("timeout"), { name: "TimeoutError" });
    fetchMock.mockRejectedValueOnce(timeoutError);
    await expect(service.listTopDeals()).rejects.toBeInstanceOf(GatewayTimeoutException);
  });
});

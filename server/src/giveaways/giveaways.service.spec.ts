import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { matchesFilter } from "./giveaway-filter";
import { GiveawaysService } from "./giveaways.service";

const MENIT = 60 * 1000;
const raw = {
  id: 609,
  title: " Game Demo Giveaway ",
  worth: "$14.99",
  thumbnail: "https://www.gamerpower.com/offers/1/demo.jpg",
  description: "Deskripsi demo",
  open_giveaway_url: "https://www.gamerpower.com/open/demo",
  type: "Game",
  platforms: "PC, Steam",
  end_date: "2027-01-10 23:59:00",
  status: "Active",
};

describe("GiveawaysService", () => {
  const fetchMock = jest.fn();
  const originalFetch = global.fetch;
  let service: GiveawaysService;

  const reply = (body: unknown, status = 200) =>
    ({ ok: status < 300, status, json: async () => body }) as Response;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") });
    jest.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
    fetchMock.mockReset();
    global.fetch = fetchMock;
    service = new GiveawaysService();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("merapikan data GamerPower dan membuang entri yang tidak layak tampil", async () => {
    fetchMock.mockResolvedValue(reply([
      raw,
      { ...raw, id: 2, status: "Expired" },
      { ...raw, id: 3, end_date: "2020-12-30 00:00:00" },
      { ...raw, id: 4, open_giveaway_url: "javascript:alert(1)" },
      { ...raw, id: 5, open_giveaway_url: "https://gamerpower.com.contoh.test/open" },
      { ...raw, id: 6, worth: "N/A", end_date: "N/A" },
      null,
    ]));

    const items = await service.listActive();

    expect(items.map((item) => item.id)).toEqual([609, 6]);
    expect(items[0]).toEqual({
      id: 609,
      title: "Game Demo Giveaway",
      type: "Game",
      platforms: "PC, Steam",
      worthUsd: 14.99,
      description: "Deskripsi demo",
      thumbnailUrl: raw.thumbnail,
      giveawayUrl: raw.open_giveaway_url,
      endDate: new Date("2027-01-10T23:59:00Z"),
    });
    expect(items[1]).toMatchObject({ worthUsd: null, endDate: null });
  });

  it("memakai satu panggilan untuk permintaan bersamaan dan selama cache 10 menit", async () => {
    fetchMock.mockResolvedValue(reply([raw]));

    await Promise.all([service.getFeed(), service.getFeed()]);
    jest.advanceTimersByTime(9 * MENIT);
    await expect(service.getFeed()).resolves.toMatchObject({ source: "HIT" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(MENIT);
    await expect(service.getFeed()).resolves.toMatchObject({ source: "MISS" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("memakai cache lama saat GamerPower gagal, paling lama satu jam", async () => {
    fetchMock.mockResolvedValueOnce(reply([raw])).mockRejectedValue(new TypeError("fetch failed"));
    await service.getFeed();

    jest.advanceTimersByTime(11 * MENIT);
    const stale = await service.getFeed();
    expect(stale.source).toBe("STALE");
    expect(stale.items).toHaveLength(1);

    jest.advanceTimersByTime(50 * MENIT);
    await expect(service.getFeed()).rejects.toMatchObject({ status: 502 });
  });

  it("meneruskan kegagalan GamerPower dan mencoba lagi pada permintaan berikutnya", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(null, 500))
      .mockResolvedValueOnce(reply({ message: "bukan daftar" }))
      .mockRejectedValueOnce(Object.assign(new Error("timeout"), { name: "TimeoutError" }))
      .mockResolvedValueOnce(reply([raw]));

    await expect(service.getFeed()).rejects.toMatchObject({ status: 502 });
    await expect(service.getFeed()).rejects.toMatchObject({ status: 502 });
    await expect(service.getFeed()).rejects.toMatchObject({ status: 504 });
    await expect(service.getFeed()).resolves.toMatchObject({ source: "MISS" });
  });

  it("menganggap balasan 201 sebagai daftar kosong", async () => {
    fetchMock.mockResolvedValue(reply({ status: 0, status_message: "No active giveaways" }, 201));
    await expect(service.listActive()).resolves.toEqual([]);
  });
});

describe("matchesFilter", () => {
  it("mencocokkan platform secara utuh dan alias tipe GamerPower", () => {
    const giveaway = { platforms: "PC, Xbox Series X|S", type: "Early Access" };
    expect(matchesFilter(giveaway, {})).toBe(true);
    expect(matchesFilter(giveaway, { platform: "xbox series x|s", type: "beta" })).toBe(true);
    expect(matchesFilter(giveaway, { platform: "steam" })).toBe(false);
    expect(matchesFilter(giveaway, { type: "game" })).toBe(false);
  });
});

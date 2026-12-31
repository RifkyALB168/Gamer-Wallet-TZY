import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import { getGiveaways } from "../services/gamerpower";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { useGiveawayBookmarks } from "../hooks/useGiveawayBookmarks";
import { BookmarkPanel } from "../components/freegames/BookmarkPanel";
import { GiveawayCard } from "../components/freegames/GiveawayCard";
import { GiveawayPicks } from "../components/freegames/GiveawayPicks";

// Nilai platform dan tipe harus sama dengan server/src/giveaways/giveaway-filter.ts.
const PLATFORM_OPTIONS = [
  { value: "all", label: "Semua platform" },
  { value: "pc", label: "PC" },
  { value: "steam", label: "Steam" },
  { value: "epic games store", label: "Epic Games Store" },
  { value: "gog", label: "GOG" },
  { value: "playstation 4", label: "PlayStation 4" },
  { value: "playstation 5", label: "PlayStation 5" },
  { value: "xbox one", label: "Xbox One" },
  { value: "xbox series x|s", label: "Xbox Series X/S" },
  { value: "nintendo switch", label: "Nintendo Switch" },
  { value: "android", label: "Android" },
  { value: "ios", label: "iOS" },
  { value: "drm-free", label: "DRM-Free" },
  { value: "itch.io", label: "itch.io" },
];

const TYPE_OPTIONS = [
  { value: "all", label: "Semua tipe" },
  { value: "game", label: "Game" },
  { value: "loot", label: "Loot / Lainnya" },
  { value: "dlc", label: "DLC" },
  { value: "beta", label: "Beta / Playtest" },
];

// Tipe dari GamerPower yang namanya berbeda dari pilihan filter.
const TYPE_ALIASES = { loot: ["loot", "other"], beta: ["beta", "early access"] };

function LoadingCards() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Memuat giveaway" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="aspect-[16/9] animate-pulse bg-slate-800" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-800" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-800" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-800" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FreeGames() {
  const [giveaways, setGiveaways] = useState([]);
  const [platform, setPlatform] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const { rate, date: rateDate } = useExchangeRate();
  const bookmarks = useGiveawayBookmarks();

  useEffect(() => {
    const controller = new AbortController();

    async function loadGiveaways() {
      setStatus("loading");
      setErrorMessage("");

      try {
        const data = await getGiveaways({ signal: controller.signal });
        setGiveaways(data);
        setStatus("success");
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(error.message || "Terjadi kesalahan saat memuat giveaway.");
        setStatus("error");
      }
    }

    loadGiveaways();
    return () => controller.abort();
  }, [retryKey]);

  const filteredGiveaways = useMemo(() => {
    return giveaways.filter((giveaway) => {
      const platforms = giveaway.platforms.toLowerCase().split(",").map((name) => name.trim());
      const giveawayType = giveaway.type.toLowerCase();

      const matchesPlatform =
        platform === "all" || platforms.includes(platform);
      const matchesType =
        type === "all" || (TYPE_ALIASES[type] ?? [type]).includes(giveawayType);

      return matchesPlatform && matchesType;
    });
  }, [giveaways, platform, type]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#080a0e] px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 p-6 sm:p-9">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">
              Gamer Wallet TZY · Free Games
            </p>
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                  Temukan game gratis
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400 sm:text-base">
                  Pantau giveaway game, DLC, dan item gratis yang sedang aktif.
                  Pilih platform dan tipe giveaway yang kamu cari.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-5 py-4">
                <p className="text-sm text-slate-400">Giveaway aktif tersedia</p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-300">
                  {status === "success" ? filteredGiveaways.length : "—"}
                </p>
              </div>
            </div>
          </header>

          <section aria-label="Filter giveaway" className="mb-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="free-games-platform" className="mb-2 block text-sm font-semibold text-slate-200">
                  Platform
                </label>
                <select
                  id="free-games-platform"
                  value={platform}
                  onChange={(event) => setPlatform(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                >
                  {PLATFORM_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="free-games-type" className="mb-2 block text-sm font-semibold text-slate-200">
                  Tipe giveaway
                </label>
                <select
                  id="free-games-type"
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                >
                  {TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-400" aria-live="polite">
                {status === "success"
                  ? `${filteredGiveaways.length} giveaway ditemukan`
                  : status === "loading"
                    ? "Sedang mengambil data giveaway…"
                    : "Data giveaway belum dapat ditampilkan"}
              </p>
              <button
                type="button"
                onClick={() => { setPlatform("all"); setType("all"); }}
                className="min-h-10 rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:border-emerald-400 hover:text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                Reset filter
              </button>
            </div>
          </section>

          <BookmarkPanel {...bookmarks} />

          {bookmarks.token && (
            <GiveawayPicks
              key={`${bookmarks.token}:${platform}:${type}`}
              token={bookmarks.token}
              platform={platform}
              type={type}
              rate={rate}
            />
          )}

          {status === "loading" && <LoadingCards />}

          {status === "error" && (
            <section role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-6 text-center">
              <h2 className="text-lg font-bold text-white">Data giveaway gagal dimuat</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-rose-200/80">{errorMessage}</p>
              <p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-slate-400">
                Periksa koneksi internet Anda, lalu coba lagi. Jika masih gagal, layanan GamerPower mungkin sedang terganggu.
              </p>
              <button
                type="button"
                onClick={() => setRetryKey((value) => value + 1)}
                className="mt-5 min-h-11 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Coba lagi
              </button>
            </section>
          )}

          {status === "success" && filteredGiveaways.length === 0 && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 px-5 py-12 text-center">
              <p className="text-lg font-bold text-white">Belum ada giveaway yang cocok</p>
              <p className="mt-2 text-sm text-slate-400">
                Coba pilih platform atau tipe lain untuk melihat giveaway yang tersedia.
              </p>
            </section>
          )}

          {status === "success" && filteredGiveaways.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredGiveaways.map((giveaway) => (
                <GiveawayCard
                  key={giveaway.id}
                  giveaway={giveaway}
                  rate={rate}
                  bookmark={bookmarks.items.find((item) => item.giveawayId === giveaway.id)}
                  canSave={bookmarks.status === "ready"}
                  busy={bookmarks.busyId !== null}
                  onSave={bookmarks.simpan}
                  onRemove={bookmarks.hapus}
                />
              ))}
            </div>
          )}

          <p className="mt-8 text-center text-xs leading-5 text-slate-500">
            Data giveaway disediakan oleh{" "}
            <a
              href="https://www.gamerpower.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200"
            >
              GamerPower<span className="sr-only"> (buka di tab baru)</span>
            </a>
            . Ketersediaan dan batas klaim dapat berubah sewaktu-waktu; periksa syarat di halaman sumber.
          </p>
          <p className="mt-2 text-center text-xs leading-5 text-slate-500">
            Nilai dalam rupiah adalah perkiraan dari kurs Bank Sentral Eropa
            {rateDate ? ` per ${rateDate}` : ""}, bukan kurs toko.
          </p>
        </div>
      </main>
    </>
  );
}

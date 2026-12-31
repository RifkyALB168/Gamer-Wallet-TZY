import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import GameCardSkeleton from "../components/GameCardSkeleton";
import HomeSummaryCard from "../components/home/HomeSummaryCard";
import Navbar from "../components/Navbar";
import SearchBar from "../components/search/SearchBar";
import WishlistStatus from "../components/wishlist/WishlistStatus";
import { useAuth } from "../hooks/useAuth";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { useHomeFeeds } from "../hooks/useHomeFeeds";
import { useStores } from "../hooks/useStores";
import { useWishlist } from "../hooks/useWishlist";
import { formatRupiah, usdKeRupiah } from "../utils/formatRupiah";
import { sisaHari } from "../utils/formatTanggal";

const DEAL_TABS = [
  { id: "semua", label: "Semua" },
  { id: "steam", label: "Steam" },
  { id: "epic", label: "Epic Games" },
  { id: "diskon70", label: "Diskon >70%" },
];

const NOMINAL_OPSI = [
  { label: "Rp 50rb", value: 50_000 },
  { label: "Rp 100rb", value: 100_000 },
  { label: "Rp 250rb", value: 250_000 },
  { label: "Rp 500rb", value: 500_000 },
];

const TREN_TAGS = ["Black Myth: Wukong", "Helldivers 2", "Hollow Knight", "Hades II"];

function formatSisaWaktu(endDate) {
  if (!endDate) return "Waktu terbatas";
  const hari = sisaHari(endDate);
  if (hari <= 0) return "Segera berakhir";
  if (hari === 1) return "Sisa 1 hari";
  return `Sisa ${hari} hari`;
}

export default function Home() {
  const navigate = useNavigate();
  const auth = useAuth();
  const { rate, date: rateDate } = useExchangeRate();
  const stores = useStores();
  const wishlist = useWishlist();
  const { deals, giveaways } = useHomeFeeds();

  const [quickSearch, setQuickSearch] = useState("");
  const [activeTab, setActiveTab] = useState("semua");
  const [monthlySaving, setMonthlySaving] = useState(100_000);

  const storeMap = useMemo(
    () => Object.fromEntries(stores.map((toko) => [toko.id, toko.nama])),
    [stores],
  );

  const featuredGame = deals.items[0] ?? null;

  const filteredDeals = useMemo(() => {
    const query = quickSearch.trim().toLowerCase();
    return deals.items
      .filter((game) => {
        if (query && !game.judul.toLowerCase().includes(query)) return false;
        const namaToko = (storeMap[game.storeId] || "").toLowerCase();
        if (activeTab === "steam") return namaToko.includes("steam");
        if (activeTab === "epic") return namaToko.includes("epic");
        if (activeTab === "diskon70") return game.diskonPersen >= 70;
        return true;
      })
      .slice(0, 8);
  }, [deals.items, quickSearch, activeTab, storeMap]);

  const maxDiscount = useMemo(() => {
    if (deals.items.length === 0) return null;
    return Math.max(...deals.items.map((d) => d.diskonPersen));
  }, [deals.items]);

  const visibleGiveaways = giveaways.items.slice(0, 4);

  const wishlistUnavailable = wishlist.status === "error";
  const wishlistTotalIdr =
    wishlist.status === "ready" && rate ? usdKeRupiah(wishlist.totalUsd, rate) : 0;
  const estimatedMonths =
    wishlistTotalIdr > 0 && monthlySaving > 0 ? Math.ceil(wishlistTotalIdr / monthlySaving) : 0;

  function handleSearchSubmit(event) {
    event.preventDefault();
    navigate("/search");
  }

  function handleToggleWishlist(game) {
    if (!auth.token) {
      navigate("/login", { state: { from: "/" } });
      return;
    }
    wishlist.toggle(game.id);
  }

  return (
    <div className="min-h-screen bg-[#14151B] text-white">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#003822]/40 border border-[#00E292]/30 text-[#00E292] text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-[#00E292] animate-pulse" aria-hidden="true"></span>
              Solusi Hemat Gamers Mahasiswa
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Cari Diskon Game PC, <br />
              <span className="text-[#00E292]">Sesuai Dompet Mahasiswa.</span>
            </h1>

            <p className="text-[#9CA3AF] text-base max-w-xl">
              Pantau potongan harga resmi dari Steam, Epic Games, & GOG secara real-time. Hitung alokasi uang jajan
              bulanan secara praktis dan rasional tanpa takut boncos.
            </p>

            {/* Quick Search */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <SearchBar value={quickSearch} onChange={setQuickSearch} />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#00E292] px-5 py-3 text-sm font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Cari Katalog
              </button>
            </form>

            {/* Tren Pencarian */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#9CA3AF]">Tren:</span>
              {TREN_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate("/search")}
                  className="px-3 py-1 bg-[#1A1B22] border border-[#2D2E36] rounded-lg text-[#9CA3AF] hover:border-[#00E292]/50 hover:text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Statistik Ringkas (dari data API aktual) */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-[#2D2E36]">
              <div className="bg-[#1A1B22] p-3.5 sm:p-4 rounded-xl border border-[#2D2E36]">
                <p className="text-xs text-[#9CA3AF]">Deal Teratas</p>
                <p className="text-lg sm:text-xl font-bold text-white mt-1">
                  {deals.status === "ready" ? `${deals.items.length} Game` : deals.status === "error" ? "—" : "…"}
                </p>
              </div>
              <div className="bg-[#1A1B22] p-3.5 sm:p-4 rounded-xl border border-[#2D2E36]">
                <p className="text-xs text-[#9CA3AF]">Gratis Legal</p>
                <p className="text-lg sm:text-xl font-bold text-[#00E292] mt-1">
                  {giveaways.status === "ready"
                    ? `${giveaways.items.length} Aktif`
                    : giveaways.status === "error"
                      ? "—"
                      : "…"}
                </p>
              </div>
              <div className="bg-[#1A1B22] p-3.5 sm:p-4 rounded-xl border border-[#2D2E36]">
                <p className="text-xs text-[#9CA3AF]">Hemat Hingga</p>
                <p className="text-lg sm:text-xl font-bold text-white mt-1">
                  {maxDiscount != null ? `${maxDiscount}% OFF` : deals.status === "error" ? "—" : "…"}
                </p>
              </div>
            </div>
          </div>

          {/* Banner Pilihan Hari Ini (dari CheapShark API) */}
          <div className="lg:col-span-5 bg-[#1A1B22] border border-[#2D2E36] rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[#00E292] font-semibold uppercase tracking-wider">Pilihan Hari Ini</span>
              <span className="text-[#9CA3AF]">
                {featuredGame ? storeMap[featuredGame.storeId] || "Toko Resmi" : "CheapShark Live"}
              </span>
            </div>

            {deals.status === "loading" && (
              <div role="status" className="space-y-4 animate-pulse">
                <div className="aspect-video rounded-xl bg-[#23242C]" />
                <div className="h-5 w-3/4 rounded bg-[#23242C]" />
                <div className="h-10 rounded-xl bg-[#23242C]" />
              </div>
            )}

            {deals.status === "error" && (
              <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200 space-y-3">
                <p>{deals.error}</p>
                <button
                  type="button"
                  onClick={deals.retry}
                  className="rounded-lg bg-[#23242C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2D2E36] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                >
                  Muat ulang deal
                </button>
              </div>
            )}

            {deals.status === "ready" && featuredGame && (
              <>
                <div className="relative rounded-xl overflow-hidden aspect-video bg-[#23242C]">
                  {featuredGame.diskonPersen > 0 && (
                    <span className="absolute top-3 right-3 bg-[#00E292] text-[#14151B] font-bold text-xs px-2.5 py-1 rounded-md">
                      -{featuredGame.diskonPersen}%
                    </span>
                  )}
                  <img
                    src={featuredGame.cover}
                    alt={`Sampul ${featuredGame.judul}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      if (featuredGame.thumb && e.currentTarget.src !== featuredGame.thumb) {
                        e.currentTarget.src = featuredGame.thumb;
                      }
                    }}
                  />
                </div>

                <div>
                  <h2 className="text-lg font-bold line-clamp-1">{featuredGame.judul}</h2>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">
                    Perkiraan rupiah{rateDate ? ` · Kurs ECB ${rateDate}` : ""}
                  </p>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-[#2D2E36]">
                  <div>
                    {featuredGame.diskonPersen > 0 && (
                      <span className="text-xs text-[#9CA3AF] line-through">
                        {rate ? formatRupiah(usdKeRupiah(featuredGame.hargaAsliUsd, rate)) : "…"}
                      </span>
                    )}
                    <p className="text-lg font-extrabold text-[#00E292] font-mono">
                      {rate ? `≈ ${formatRupiah(usdKeRupiah(featuredGame.hargaUsd, rate))}` : "Menghitung…"}
                    </p>
                  </div>
                  <span className="text-xs text-[#9CA3AF] bg-[#23242C] px-2.5 py-1 rounded-md">
                    {storeMap[featuredGame.storeId] || "Toko Resmi"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to={`/game/${featuredGame.id}`}
                    className="py-2.5 bg-[#23242C] hover:bg-[#2D2E36] text-white font-semibold rounded-xl text-center transition text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                  >
                    Detail Harga
                  </Link>
                  <Link
                    to="/budget"
                    className="py-2.5 bg-[#00E292] hover:brightness-110 text-[#14151B] font-bold rounded-xl text-center transition text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                  >
                    Hitung Tabungan
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        {/* SECTION: AI RINGKASAN HOME */}
        <HomeSummaryCard token={auth.token} rate={rate} rateDate={rateDate} />

        {/* SECTION: DEAL TERMURAH HARI INI (CheapShark Live) */}
        <section aria-labelledby="home-deals-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p className="text-xs text-[#00E292] font-semibold uppercase tracking-wider">CHEAPSHARK • LIVE FEED</p>
              <h2 id="home-deals-heading" className="text-2xl font-bold">
                Deal Termurah Hari Ini
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Perkiraan harga rupiah dari CheapShark
                {rate && rateDate ? ` · Kurs ECB ${rateDate}` : ""}.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 bg-[#1A1B22] p-1.5 rounded-xl border border-[#2D2E36]">
              {DEAL_TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] ${
                      isSelected ? "bg-[#00E292] text-[#14151B] font-bold" : "text-[#9CA3AF] hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {deals.status === "loading" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="status" aria-label="Memuat daftar diskon">
              {[0, 1, 2, 3].map((i) => (
                <GameCardSkeleton key={i} />
              ))}
            </div>
          )}

          {deals.status === "error" && (
            <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-center space-y-3">
              <p className="text-sm text-red-200">{deals.error}</p>
              <button
                type="button"
                onClick={deals.retry}
                className="rounded-xl bg-[#1A1B22] border border-[#343640] px-4 py-2 text-xs font-semibold text-white hover:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Coba Muat Ulang Diskon
              </button>
            </div>
          )}

          {deals.status === "ready" && filteredDeals.length === 0 && (
            <div className="rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-6 text-center space-y-3">
              <p className="text-sm text-[#9CA3AF]">
                Tidak ada deal yang cocok dengan filter saat ini.
              </p>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("semua");
                    setQuickSearch("");
                  }}
                  className="rounded-xl border border-[#343640] bg-[#23242C] px-4 py-2 text-xs font-semibold text-white hover:border-[#00E292]"
                >
                  Reset Filter
                </button>
                <Link
                  to="/search"
                  className="rounded-xl bg-[#00E292] px-4 py-2 text-xs font-bold text-[#14151B]"
                >
                  Buka Cari Game
                </Link>
              </div>
            </div>
          )}

          {(wishlistUnavailable || wishlist.actionError) && (
            <WishlistStatus {...wishlist} />
          )}

          {deals.status === "ready" && filteredDeals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredDeals.map((game) => {
                const inWishlist = wishlist.ada(game.id);
                const namaToko = storeMap[game.storeId] || "Toko Resmi";
                return (
                  <article
                    key={game.id}
                    className="bg-[#1A1B22] border border-[#2D2E36] rounded-2xl p-4 space-y-3 flex flex-col justify-between hover:border-[#00E292]/50 transition"
                  >
                    <div className="space-y-3">
                      <div className="relative aspect-video bg-[#23242C] rounded-xl overflow-hidden">
                        {game.diskonPersen > 0 && (
                          <span className="absolute top-2 right-2 bg-[#00E292] text-[#14151B] font-bold text-[10px] px-2 py-0.5 rounded">
                            -{game.diskonPersen}%
                          </span>
                        )}
                        <img
                          src={game.cover}
                          alt={`Sampul ${game.judul}`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            if (game.thumb && e.currentTarget.src !== game.thumb) {
                              e.currentTarget.src = game.thumb;
                            }
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#9CA3AF]">
                        <span className="truncate">{namaToko}</span>
                        <span>Resmi</span>
                      </div>
                      <h3 className="font-bold text-sm line-clamp-2 min-h-10">{game.judul}</h3>
                    </div>

                    <div className="pt-3 border-t border-[#2D2E36] space-y-3">
                      <div>
                        {game.diskonPersen > 0 && (
                          <span className="text-[11px] text-[#9CA3AF] line-through">
                            {rate ? formatRupiah(usdKeRupiah(game.hargaAsliUsd, rate)) : "…"}
                          </span>
                        )}
                        <p className="text-base font-extrabold text-[#00E292] font-mono">
                          {rate ? `≈ ${formatRupiah(usdKeRupiah(game.hargaUsd, rate))}` : "…"}
                        </p>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        <Link
                          to={`/game/${game.id}`}
                          className="col-span-3 py-2 bg-[#23242C] hover:bg-[#2D2E36] rounded-xl text-xs font-semibold text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                        >
                          Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleWishlist(game)}
                          disabled={Boolean(wishlist.busy) || wishlist.status === "loading" || wishlistUnavailable}
                          aria-pressed={inWishlist}
                          title={inWishlist ? "Hapus dari Wishlist" : "Simpan ke Wishlist"}
                          className={`col-span-2 py-2 rounded-xl text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] disabled:opacity-60 ${
                            inWishlist
                              ? "bg-[#00E292] text-[#14151B]"
                              : "bg-[#23242C] text-white hover:bg-[#2D2E36]"
                          }`}
                        >
                          {inWishlist ? "✓ Simpan" : "+ Wishlist"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION: GAME GRATIS & ESTIMATOR TABUNGAN */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="text-xs text-[#00E292] font-semibold uppercase tracking-wider">
                  GAMERPOWER • LIVE FEED
                </p>
                <h2 className="text-2xl font-bold">Game Gratis Resmi</h2>
                <p className="text-xs text-[#9CA3AF]">
                  Data giveaway aktif dari GamerPower. Klaim langsung di halaman penyedia resmi.
                </p>
              </div>
              <Link
                to="/free-games"
                className="px-3.5 py-1.5 bg-[#003822] text-[#00E292] border border-[#00E292]/30 text-xs font-bold rounded-full hover:bg-[#00E292] hover:text-[#14151B] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Lihat Semua →
              </Link>
            </div>

            {giveaways.status === "loading" && (
              <div role="status" className="space-y-3 animate-pulse">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-24 rounded-2xl border border-[#2D2E36] bg-[#1A1B22]" />
                ))}
              </div>
            )}

            {giveaways.status === "error" && (
              <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-center space-y-3">
                <p className="text-sm text-red-200">{giveaways.error}</p>
                <button
                  type="button"
                  onClick={giveaways.retry}
                  className="rounded-xl bg-[#1A1B22] border border-[#343640] px-4 py-2 text-xs font-semibold text-white hover:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                >
                  Coba Muat Ulang Giveaway
                </button>
              </div>
            )}

            {giveaways.status === "ready" && visibleGiveaways.length === 0 && (
              <div className="rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-6 text-center text-sm text-[#9CA3AF]">
                Belum ada giveaway aktif yang tersedia saat ini.
              </div>
            )}

            {giveaways.status === "ready" && visibleGiveaways.length > 0 && (
              <div className="space-y-3">
                {visibleGiveaways.map((free) => (
                  <article
                    key={free.id}
                    className="bg-[#1A1B22] border border-[#2D2E36] p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-[#00E292]/40 transition"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-24 h-16 bg-[#23242C] rounded-xl overflow-hidden shrink-0">
                        {free.thumbnailUrl ? (
                          <img
                            src={free.thumbnailUrl}
                            alt={free.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-[#9CA3AF]">
                            Giveaway
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="px-2 py-0.5 bg-[#00E292]/20 text-[#00E292] text-[10px] font-bold rounded">
                          {free.type || "Gratis"}
                        </span>
                        <h3 className="font-bold text-sm mt-1 line-clamp-1">{free.title}</h3>
                        <p className="text-xs text-[#9CA3AF] line-clamp-1">Platform: {free.platforms}</p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0">
                      <span className="text-[11px] bg-[#23242C] text-[#9CA3AF] px-2.5 py-1 rounded-lg">
                        {formatSisaWaktu(free.endDate)}
                      </span>
                      <div className="text-right">
                        {free.worthUsd != null && rate && (
                          <span className="text-xs text-[#9CA3AF] line-through mr-2">
                            {formatRupiah(usdKeRupiah(free.worthUsd, rate))}
                          </span>
                        )}
                        <span className="text-sm font-extrabold text-[#00E292] font-mono">Rp 0</span>
                      </div>
                      <a
                        href={free.giveawayUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-[#00E292] hover:brightness-110 text-[#14151B] font-bold text-xs rounded-xl transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                      >
                        Klaim ↗
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Estimator Tabungan Mini (terhubung ke Wishlist akun) */}
          <aside className="lg:col-span-5 bg-[#1A1B22] border border-[#2D2E36] rounded-2xl p-6 space-y-6 flex flex-col justify-between h-fit">
            <div className="space-y-4">
              <div>
                <h2 className="font-bold text-base">Estimator Tabungan Cepat</h2>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Estimasi waktu menabung dihitung dari total perkiraan Wishlist akunmu (dibulatkan ke atas).
                </p>
              </div>

              <div className="bg-[#23242C] p-4 rounded-xl border border-[#2D2E36] flex justify-between items-center gap-3">
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">Perkiraan Total Wishlist:</p>
                  <p className="text-xl font-extrabold text-white mt-0.5 font-mono">
                    {wishlist.status === "ready"
                      ? rate
                        ? formatRupiah(wishlistTotalIdr)
                        : "Menghitung…"
                      : wishlist.status === "loading"
                        ? "Memuat…"
                        : wishlistUnavailable
                          ? "Belum tersedia"
                          : "Rp 0"}
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-[#003822] text-[#00E292] text-xs font-semibold rounded-lg border border-[#00E292]/30 shrink-0">
                  {wishlist.status === "ready" ? `${wishlist.items.length} Game` : "Akun"}
                </span>
              </div>

              {wishlist.status === "guest" && (
                <p className="text-xs text-[#9CA3AF]">
                  <Link to="/login" state={{ from: "/" }} className="text-[#00E292] font-semibold hover:underline">
                    Masuk ke akun
                  </Link>{" "}
                  untuk menghitung otomatis dari daftar Wishlist milikmu.
                </p>
              )}

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9CA3AF]">Tabungan per Bulan:</span>
                  <span className="font-bold text-[#00E292] font-mono">{formatRupiah(monthlySaving)}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {NOMINAL_OPSI.map((opsi) => {
                    const selected = monthlySaving === opsi.value;
                    return (
                      <button
                        key={opsi.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setMonthlySaving(opsi.value)}
                        className={`py-2 text-xs font-semibold rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] ${
                          selected
                            ? "bg-[#00E292] text-[#14151B] border-[#00E292]"
                            : "bg-[#23242C] text-[#9CA3AF] border-[#2D2E36] hover:text-white"
                        }`}
                      >
                        {opsi.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#23242C] p-4 rounded-xl border border-[#2D2E36] flex justify-between items-center">
                <span className="text-xs text-[#9CA3AF]">Estimasi Waktu Tercapai:</span>
                <span className="text-xl font-extrabold text-[#00E292] font-mono">
                  {wishlistUnavailable ? "—" : (
                    <>
                      {estimatedMonths} <span className="text-xs text-white font-sans font-normal">Bulan</span>
                    </>
                  )}
                </span>
              </div>
            </div>

            <Link
              to="/budget"
              className="w-full py-3 bg-[#23242C] hover:bg-[#2D2E36] border border-[#2D2E36] rounded-xl text-xs font-semibold text-center block transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
            >
              Buka Budget Planner Lengkap →
            </Link>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}

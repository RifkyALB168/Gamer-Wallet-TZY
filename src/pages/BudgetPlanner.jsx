import { useCallback, useMemo, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import GamePickerCard from "../components/budget/GamePickerCard";
import RateBadge from "../components/budget/RateBadge";
import SavedPlansCard from "../components/budget/SavedPlansCard";
import SavingsInputCard from "../components/budget/SavingsInputCard";
import TimelineCard from "../components/budget/TimelineCard";
import { useBudget } from "../hooks/useBudget";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { useWishlist } from "../hooks/useWishlist";
import { getAccessToken } from "../services/authSession.js";
import { totalHargaGameTerpilih } from "../utils/tabungan";

export function BudgetPlanner() {
  const { items, hapus } = useWishlist();
  const [pesanHitung, setPesanHitung] = useState("");
  const timelineRef = useRef(null); // https://react.dev/reference/react/useRef

  const { rate, date, loading, error, source, refresh } = useExchangeRate();

  // Item wishlist dari server berbentuk { id, gameId, title, coverUrl, priceUsd }.
  // Picker butuh dipilih, jadi semua item dinyalakan secara default:
  // server menghitung seluruh wishlist akun, bukan subset yang tercentang.
  const games = useMemo(
    () =>
      (Array.isArray(items) ? items : []).map((item) => ({
        id: item.id,
        judul: item.title,
        cover: item.coverUrl,
        hargaUsd: item.priceUsd,
        dipilih: true,
      })),
    [items],
  );

  const [dicentang, setDicentang] = useState({});
  const adaTidakTercentang = games.some((game) => dicentang[game.id] === false);

  const gamesTampil = useMemo(
    () =>
      games.map((game) => ({
        ...game,
        dipilih: dicentang[game.id] !== false,
      })),
    [games, dicentang],
  );

  const totalWishlist = useMemo(
    () => totalHargaGameTerpilih(gamesTampil, rate ?? 0),
    [gamesTampil, rate],
  );

  const {
    nominalBulanan,
    setNominalBulanan,
    reset,
    jumlahBulan,
    timeline,
    ringkasan,
    targetTercapai,
  } = useBudget({ totalWishlist });

  const toggleGame = useCallback((id) => {
    setDicentang((sekarang) => {
      const terpilih = sekarang[id] !== false;
      return { ...sekarang, [id]: !terpilih };
    });
    setPesanHitung("");
  }, []);

  const hapusGame = useCallback(
    (id) => {
      hapus(id);
      setDicentang((sekarang) => {
        if (!(id in sekarang)) return sekarang;
        const berikutnya = { ...sekarang };
        delete berikutnya[id];
        return berikutnya;
      });
      setPesanHitung("");
    },
    [hapus],
  );

  const hitungEstimasi = useCallback(() => {
    setPesanHitung(
      totalWishlist > 0
        ? "Perhitungan diperbarui. Lihat timeline di sebelah kanan."
        : "Pilih minimal satu game dulu supaya estimasi bisa dihitung.",
    );
    timelineRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [totalWishlist]);

  const masuk = Boolean(getAccessToken());

  return (
    <div className="min-h-screen bg-stone-950">
      <Navbar />
      <main className="px-4 py-8 text-gray-100 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Kalkulator Nabung
              </h1>
            </div>
          </header>

          <RateBadge
            rate={rate}
            date={date}
            loading={loading}
            error={error}
            source={source}
            onRefresh={refresh}
          />

          {adaTidakTercentang && (
            <p
              role="note"
              className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200"
            >
              Rencana yang disimpan tetap menghitung seluruh wishlist akun, bukan hanya game yang tercentang di pratinjau ini.
            </p>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <SavingsInputCard
                nominal={nominalBulanan}
                onChange={setNominalBulanan}
                onReset={reset}
                onHitung={hitungEstimasi}
                ringkasan={ringkasan}
              />
              {pesanHitung && (
                <p
                  role="status"
                  className="rounded-xl border border-gray-700 bg-gray-900/60 p-3 text-sm text-gray-300"
                >
                  {pesanHitung}
                </p>
              )}
              <SavedPlansCard
                wishlist={{ items }}
                nominalBulanan={nominalBulanan}
                bisaSimpan={masuk}
              />
            </div>

            <div className="scroll-mt-24 space-y-4" ref={timelineRef}>
              <TimelineCard
                timeline={timeline}
                jumlahBulan={jumlahBulan}
                nominalBulanan={nominalBulanan}
                targetTercapai={targetTercapai}
                totalWishlist={totalWishlist}
              />
              <GamePickerCard
                games={gamesTampil}
                onToggle={toggleGame}
                onHapus={hapusGame}
                rate={rate}
                loadingKurs={loading}
              />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default BudgetPlanner;

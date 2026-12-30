import { useState } from "react";
import { Link } from "react-router-dom";
import { requestHomeSummary } from "../../services/homeSummary";
import { formatRupiah, usdKeRupiah } from "../../utils/formatRupiah";

export default function HomeSummaryCard({ token, rate, rateDate }) {
  const [state, setState] = useState({
    token: null,
    loading: false,
    data: null,
    error: "",
  });

  // Buang ringkasan lama jika sesi akun berubah/logout.
  const active = state.token === token ? state : { loading: false, data: null, error: "" };

  async function handleGenerate() {
    if (!token || active.loading) return;
    setState({ token, loading: true, data: active.data, error: "" });
    try {
      const data = await requestHomeSummary(token);
      setState({ token, loading: false, data, error: "" });
    } catch (err) {
      setState({
        token,
        loading: false,
        data: active.data,
        error: err?.message || "Gagal membuat ringkasan Home dari AI.",
      });
    }
  }

  return (
    <section
      aria-labelledby="home-ai-summary-title"
      className="rounded-2xl border border-[#00E292]/30 bg-gradient-to-br from-[#1A1B22] via-[#1A1B22] to-[#003822]/30 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00E292]/30 bg-[#003822] px-2.5 py-0.5 text-[11px] font-semibold text-[#00E292]">
            AI Ringkasan Home • Groq
          </span>
          <h2 id="home-ai-summary-title" className="mt-2 text-lg font-bold text-white sm:text-xl">
            Ringkasan Diskon & Giveaway Hari Ini
          </h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Meringkas deal teratas CheapShark dan giveaway aktif GamerPower sesuai preferensi profilmu.
          </p>
        </div>

        {token ? (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={active.loading}
            className="shrink-0 rounded-xl bg-[#00E292] px-4 py-2.5 text-sm font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {active.loading
              ? "Menyusun Ringkasan…"
              : active.data
                ? "Perbarui Ringkasan AI"
                : "Ringkas Home dengan AI"}
          </button>
        ) : (
          <Link
            to="/login"
            state={{ from: "/" }}
            className="shrink-0 rounded-xl border border-[#00E292]/50 bg-[#003822]/60 px-4 py-2.5 text-center text-sm font-semibold text-[#00E292] transition hover:bg-[#00E292] hover:text-[#14151B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
          >
            Masuk untuk Pakai AI
          </Link>
        )}
      </div>

      {active.loading && (
        <p role="status" className="mt-4 text-sm text-[#9CA3AF]">
          Mengambil data deal & giveaway terbaru lalu meminta ringkasan ke AI…
        </p>
      )}

      {active.error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <span>{active.error}</span>
          {token && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={active.loading}
              className="rounded-lg border border-red-400/50 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
            >
              Coba lagi
            </button>
          )}
        </div>
      )}

      {active.data && (
        <div className="mt-5 space-y-4 border-t border-[#2D2E36] pt-5">
          <div>
            <h3 className="text-base font-bold text-[#00E292]">{active.data.headline}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#E5E7EB]">{active.data.summary}</p>
            <p className="mt-2 text-[11px] text-[#9CA3AF]">
              Sumber ringkasan: {active.data.sources?.dealsCount ?? 0} deal CheapShark &{" "}
              {active.data.sources?.giveawaysCount ?? 0} giveaway aktif GamerPower
              {rate && rateDate ? ` · Perkiraan rupiah mengikuti kurs ${rateDate}` : ""}.
            </p>
          </div>

          {(!active.data.sources?.dealsAvailable || !active.data.sources?.giveawaysAvailable) && (
            <p role="status" className="rounded-lg bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-xs text-amber-200">
              Sebagian sumber data sedang tidak tersedia, jadi ringkasan hanya memakai feed yang berhasil dimuat.
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {active.data.highlightedDeal && (
              <article className="rounded-xl border border-[#2D2E36] bg-[#14151B]/80 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[#00E292]">Sorotan Diskon</span>
                    <span className="rounded bg-[#00E292] px-2 py-0.5 font-bold text-[#14151B]">
                      -{active.data.highlightedDeal.savingsPercent}%
                    </span>
                  </div>
                  <h4 className="mt-2 font-bold text-white">{active.data.highlightedDeal.title}</h4>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{active.data.highlightedDeal.reason}</p>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#2D2E36] pt-3">
                  <div>
                    <span className="block text-[11px] text-[#9CA3AF] line-through">
                      {rate
                        ? formatRupiah(usdKeRupiah(active.data.highlightedDeal.normalPriceUsd, rate))
                        : `$${active.data.highlightedDeal.normalPriceUsd.toFixed(2)}`}
                    </span>
                    <span className="font-mono text-base font-extrabold text-[#00E292]">
                      {rate
                        ? `≈ ${formatRupiah(usdKeRupiah(active.data.highlightedDeal.salePriceUsd, rate))}`
                        : `$${active.data.highlightedDeal.salePriceUsd.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/game/${active.data.highlightedDeal.gameId}`}
                      className="rounded-lg border border-[#343640] bg-[#23242C] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#00E292]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                    >
                      Detail Game
                    </Link>
                    <a
                      href={active.data.highlightedDeal.dealUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-[#00E292] px-3 py-1.5 text-xs font-bold text-[#14151B] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                    >
                      Ke Toko ↗
                    </a>
                  </div>
                </div>
              </article>
            )}

            {active.data.highlightedGiveaway && (
              <article className="rounded-xl border border-[#2D2E36] bg-[#14151B]/80 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[#00E292]">Sorotan Giveaway</span>
                    <span className="rounded bg-[#003822] px-2 py-0.5 font-semibold text-[#00E292]">
                      {active.data.highlightedGiveaway.type}
                    </span>
                  </div>
                  <h4 className="mt-2 font-bold text-white">{active.data.highlightedGiveaway.title}</h4>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{active.data.highlightedGiveaway.reason}</p>
                  <p className="mt-1 text-[11px] text-[#9CA3AF]">
                    Platform: {active.data.highlightedGiveaway.platforms}
                  </p>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#2D2E36] pt-3">
                  <div>
                    {active.data.highlightedGiveaway.worthUsd != null && (
                      <span className="block text-[11px] text-[#9CA3AF] line-through">
                        {rate
                          ? formatRupiah(usdKeRupiah(active.data.highlightedGiveaway.worthUsd, rate))
                          : `$${active.data.highlightedGiveaway.worthUsd.toFixed(2)}`}
                      </span>
                    )}
                    <span className="font-mono text-base font-extrabold text-[#00E292]">Gratis (Rp 0)</span>
                  </div>
                  <a
                    href={active.data.highlightedGiveaway.giveawayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-[#00E292] px-3 py-1.5 text-xs font-bold text-[#14151B] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                  >
                    Klaim Giveaway ↗
                  </a>
                </div>
              </article>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

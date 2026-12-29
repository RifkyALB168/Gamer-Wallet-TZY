import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../services/api";
import { getGiveawayPicks } from "../../services/giveawayPicks";
import { formatTanggal } from "../../utils/formatTanggal";
import { PriceIDR } from "../PriceIDR";

/** Beri `key` dari token dan filter supaya saran lama hilang saat salah satunya berubah. */
export function GiveawayPicks({ token, platform, type, rate }) {
  const [state, setState] = useState({ status: "idle", picks: [], error: null });
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function mintaSaran() {
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ status: "loading", picks: [], error: null });
    try {
      const picks = await getGiveawayPicks({ token, platform, type, signal: controller.signal });
      if (!controller.signal.aborted) setState({ status: "ready", picks, error: null });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        status: "error",
        picks: [],
        error: error instanceof ApiError ? error.message : "Rekomendasi gagal dimuat. Coba lagi.",
      });
    }
  }

  return (
    <section aria-labelledby="picks-title" className="mb-7 rounded-2xl border border-emerald-300/20 bg-emerald-950/20 p-4 sm:p-5">
      <h2 id="picks-title" className="font-bold text-white">Rekomendasi AI</h2>
      <p className="mt-1 text-sm text-slate-400">
        Maksimal 3 saran dari 12 giveaway terbaru yang sesuai filter. Giveaway yang sudah diklaim atau dilewati tidak ikut.
      </p>
      <button
        type="button"
        disabled={state.status === "loading"}
        onClick={mintaSaran}
        className="mt-3 min-h-11 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-60"
      >
        {state.status === "loading" ? "Meminta rekomendasi…" : "Minta rekomendasi"}
      </button>

      {state.error && <p role="alert" className="mt-3 text-sm text-rose-300">{state.error}</p>}
      <div aria-live="polite">
        {state.picks.length > 0 && (
          <ol className="mt-4 grid gap-3 lg:grid-cols-3">
            {state.picks.map((pick) => (
              <li key={pick.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <a
                  href={pick.giveawayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-white hover:text-emerald-300 focus-visible:outline-2"
                >
                  {pick.title}<span className="sr-only"> (buka di tab baru)</span>
                </a>
                <p className="mt-1 text-xs text-emerald-300">
                  {pick.worthUsd ? <PriceIDR usd={pick.worthUsd} rate={rate} /> : "Gratis"}
                  {pick.endDate && ` · Berakhir ${formatTanggal(pick.endDate)}`}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">{pick.reason}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export default GiveawayPicks;

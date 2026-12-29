import { formatTanggal } from "../../utils/formatTanggal";

const STATUS_OPTIONS = [
  { value: "SAVED", label: "Ingin diklaim" },
  { value: "CLAIMED", label: "Sudah diklaim" },
  { value: "SKIPPED", label: "Dilewati" },
];

function keteranganTanggal(endDate) {
  if (!endDate) return "Tanggal berakhir tidak disebutkan";
  const berakhir = new Date(endDate) <= new Date();
  return `${berakhir ? "Sudah berakhir" : "Berakhir"} ${formatTanggal(endDate)}`;
}

export function BookmarkPanel({
  items, status, error, actionError, busyId, ubahStatus, hapus, muatUlang,
}) {
  return (
    <section aria-labelledby="bookmark-title" className="mb-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <h2 id="bookmark-title" className="font-bold text-white">
        Bookmark saya{status === "ready" ? ` (${items.length})` : ""}
      </h2>

      {status === "guest" && (
        <p className="mt-2 text-sm text-slate-400">
          Masuk ke akun untuk menyimpan giveaway dan meminta rekomendasi.
        </p>
      )}
      {status === "loading" && <p role="status" className="mt-2 text-sm text-slate-400">Memuat bookmark…</p>}
      {status === "error" && (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-rose-300">
          <p role="alert">{error}</p>
          <button type="button" onClick={muatUlang} className="rounded px-2 py-1 underline focus-visible:outline-2">
            Muat ulang bookmark
          </button>
        </div>
      )}
      {actionError && <p role="alert" className="mt-2 text-sm text-rose-300">{actionError}</p>}

      {status === "ready" && items.length === 0 && (
        <p className="mt-2 text-sm text-slate-400">
          Belum ada bookmark. Tekan Simpan bookmark pada giveaway yang kamu incar.
        </p>
      )}
      {status === "ready" && items.length > 0 && (
        <ul className="mt-3 max-h-96 divide-y divide-slate-800 overflow-y-auto">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <a
                  href={item.giveawayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-white hover:text-emerald-300 focus-visible:outline-2"
                >
                  {item.title}<span className="sr-only"> (buka di tab baru)</span>
                </a>
                <p className="mt-1 text-xs text-slate-400">
                  {item.platforms} · {keteranganTanggal(item.endDate)}
                </p>
              </div>
              <div className="flex gap-2">
                <select
                  aria-label={`Status ${item.title}`}
                  value={item.status}
                  disabled={busyId !== null}
                  onChange={(event) => ubahStatus(item, event.target.value)}
                  className="min-h-10 rounded-lg border border-slate-700 bg-slate-950 px-2 text-sm text-white outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 disabled:opacity-60"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`Hapus bookmark ${item.title}`}
                  disabled={busyId !== null}
                  onClick={() => hapus(item)}
                  className="min-h-10 rounded-lg border border-rose-400/30 px-3 text-sm text-rose-200 hover:bg-rose-950/40 focus:outline-none focus:ring-2 focus:ring-rose-300 disabled:opacity-60"
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default BookmarkPanel;

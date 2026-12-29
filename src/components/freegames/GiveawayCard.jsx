import { formatTanggal } from "../../utils/formatTanggal";
import { PriceIDR } from "../PriceIDR";

export function GiveawayCard({ giveaway, rate, bookmark, canSave, busy, onSave, onRemove }) {
  const { title, thumbnailUrl, worthUsd } = giveaway;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 transition hover:-translate-y-1 hover:border-emerald-400/60">
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-800">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={`Gambar ${title}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Gambar tidak tersedia
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-emerald-300/30 bg-slate-950/90 px-3 py-1 text-xs font-semibold text-emerald-300">
          {giveaway.type}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="line-clamp-2 text-lg font-bold leading-snug text-white">{title}</h2>
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-400">
          {giveaway.description || "Lihat halaman giveaway untuk informasi dan ketentuan klaim."}
        </p>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-slate-500">Platform</dt>
            <dd className="text-right text-slate-200">{giveaway.platforms || "Platform tidak disebutkan"}</dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-slate-500">Harga</dt>
            <dd className="text-right font-semibold text-emerald-300">
              {worthUsd ? <PriceIDR usd={worthUsd} rate={rate} /> : "Gratis"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-slate-500">Berakhir</dt>
            <dd className="text-right text-slate-200">
              {giveaway.endDate ? formatTanggal(giveaway.endDate) : "Tidak disebutkan"}
            </dd>
          </div>
        </dl>

        <a
          href={giveaway.giveawayUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-slate-900"
        >
          Lihat Giveaway <span className="sr-only">(buka di tab baru)</span>
        </a>
        {canSave && (
          <button
            type="button"
            aria-label={`${bookmark ? "Hapus" : "Simpan"} bookmark ${title}`}
            disabled={busy}
            onClick={() => (bookmark ? onRemove(bookmark) : onSave(giveaway.id))}
            className="mt-2 min-h-11 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:opacity-60"
          >
            {bookmark ? "Hapus bookmark" : "Simpan bookmark"}
          </button>
        )}
      </div>
    </article>
  );
}

export default GiveawayCard;

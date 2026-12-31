import { useState } from "react";
import { ApiError, apiRequest } from "../../services/api.js";
import { getAccessToken } from "../../services/authSession.js";
import { RENTANG_HARGA } from "../../utils/searchFilters";
import PriceFilter from "./PriceFilter";
import StoreFilter from "./StoreFilter";

/**
 * Kalimat pencarian -> usulan filter dari AI -> diperiksa pengguna -> diterapkan.
 * @param {object} props
 * @param {{id: string, nama: string}[]} props.stores
 * @param {(filter: object) => void} props.onApply
 */
export function AiFilterBox({ stores, onApply }) {
  const [kalimat, setKalimat] = useState("");
  const [draf, setDraf] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const minta = async (e) => {
    e.preventDefault();
    if (loading || kalimat.trim().length < 3) return;
    setLoading(true);
    setError(null);
    setDraf(null);
    try {
      const hasil = await apiRequest("/search-presets/ai/filters", {
        method: "POST",
        body: { query: kalimat.trim() },
        token: getAccessToken(),
      });
      const rentang = RENTANG_HARGA.find(
        (r) => r.min === hasil.minPrice && r.max === hasil.maxPrice,
      );
      setDraf({
        title: hasil.title ?? "",
        rentangId: rentang?.id ?? "semua",
        storeIds: hasil.storeIds,
      });
    } catch (err) {
      // Pesan server (429, 502, 503, 504) sudah aman ditampilkan.
      setError(err instanceof ApiError ? err.message : "Bantuan AI gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const terapkan = () => {
    const { min, max } = RENTANG_HARGA.find((r) => r.id === draf.rentangId);
    onApply({ title: draf.title.trim(), minPrice: min, maxPrice: max, storeIds: draf.storeIds });
    setDraf(null);
  };

  return (
    <section aria-label="Cari dengan AI" className="border-t border-stone-800 pt-5">
      <form onSubmit={minta} className="flex flex-wrap gap-2">
        <label htmlFor="kalimat-ai" className="sr-only">Kalimat pencarian untuk AI</label>
        <input
          id="kalimat-ai"
          value={kalimat}
          onChange={(e) => setKalimat(e.target.value)}
          maxLength={200}
          placeholder="Contoh: Hades di Steam di bawah 100 ribu"
          className="min-w-0 flex-1 basis-full sm:basis-0 rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-gray-100 placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || kalimat.trim().length < 3}
          className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Buat filter dengan AI"}
        </button>
      </form>

      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}

      {draf && (
        <div className="mt-3 space-y-4 rounded-xl bg-stone-950 p-4">
          <p className="text-sm text-stone-400">Periksa usulan filter sebelum diterapkan.</p>
          <label className="block text-sm">
            Judul game
            <input
              value={draf.title}
              onChange={(e) => setDraf({ ...draf, title: e.target.value })}
              maxLength={100}
              className="mt-1 block w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-gray-100 focus:border-emerald-400 focus:outline-none"
            />
          </label>
          <PriceFilter value={draf.rentangId} onChange={(rentangId) => setDraf({ ...draf, rentangId })} />
          <StoreFilter stores={stores} selected={draf.storeIds} onChange={(storeIds) => setDraf({ ...draf, storeIds })} />
          <div className="flex gap-2">
            <button type="button" onClick={terapkan}
              className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-emerald-300">
              Terapkan filter
            </button>
            <button type="button" onClick={() => setDraf(null)}
              className="rounded-xl bg-stone-800 px-4 py-2 text-sm text-gray-100 hover:bg-stone-700">
              Batal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default AiFilterBox;

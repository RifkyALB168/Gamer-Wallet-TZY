import { useCallback, useEffect, useRef, useState } from "react";
import {
  createBudgetPlan,
  deleteBudgetPlan,
  explainBudgetPlan,
  listBudgetPlans,
  updateBudgetPlan,
  PESAN_BELUM_MASUK,
  PESAN_WISHLIST_KOSONG,
} from "../../services/budgetPlans.js";
import { formatRupiah } from "../../utils/formatRupiah.js";
import { formatTanggal } from "../../utils/formatTanggal.js";

const MENUNGGU = { simpan: false, perRencana: {}, penjelasan: {} };

function teksError(error, cadangan = "Terjadi kesalahan, coba lagi.") {
  return error?.message ? String(error.message) : cadangan;
}

/**
 * Kartu rencana tersimpan untuk halaman Budget Planner.
 *
 * Simpan, daftar, ubah nominal, hapus, dan penjelasan AI semua lewat API.
 * Angka yang ditampilkan setelah aksi selesai berasal dari server
 * (totalIdr, months, rateUsdIdr, rateDate), bukan hitungan ulang lokal.
 * Kegagalan satu aksi tidak mengosongkan halaman atau daftar yang sudah ada.
 *
 * @param {object} props
 * @param {{ items: Array<object> }} props.wishlist wishlist akun saat ini (untuk blokir simpan bila kosong)
 * @param {number} props.nominalBulanan nominal dari input simulasi
 * @param {boolean} props.bisaSimpan false bila belum masuk
 * @param {() => void} [props.onSimpanBerhasil]
 */
export function SavedPlansCard({
  wishlist,
  nominalBulanan,
  bisaSimpan,
  onSimpanBerhasil,
}) {
  const [rencana, setRencana] = useState([]);
  const [namaRencana, setNamaRencana] = useState("");
  const [muat, setMuat] = useState(false);
  const [sudahMuat, setSudahMuat] = useState(false);
  const [galat, setGalat] = useState(null);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(MENUNGGU);
  const [penjelasan, setPenjelasan] = useState({});
  const [editNominal, setEditNominal] = useState({});
  const daftarRef = useRef(null);

  const itemWishlist = wishlist?.items ?? [];
  const wishlistKosong = itemWishlist.length === 0;

  const aturSibukRencana = useCallback((id, kunci, nilai) => {
    setSibuk((sekarang) => ({
      ...sekarang,
      [kunci]: { ...sekarang[kunci], [id]: nilai },
    }));
  }, []);

  const muatDaftar = useCallback(async ({ senyap = false } = {}) => {
    if (!bisaSimpan) {
      setRencana([]);
      setSudahMuat(true);
      return;
    }

    if (!senyap) setMuat(true);
    setGalat(null);

    try {
      const hasil = await listBudgetPlans();
      setRencana(Array.isArray(hasil) ? hasil : []);
      setSudahMuat(true);
    } catch (error) {
      // Daftar lama tetap ditampilkan; yang gagal hanya pemuatan ulang ini.
      setGalat(teksError(error, "Rencana tersimpan tidak bisa dimuat."));
    } finally {
      if (!senyap) setMuat(false);
    }
  }, [bisaSimpan]);

  const muatPertama = useRef(false);

  // Pemuatan awal mengikuti pola SavingsInputCard: tidak ada setState sinkron
  // di dalam effect. Effect hanya menyerahkan promise ke handler async, dan
  // setState terjadi setelah await di handler itu.
  useEffect(() => {
    if (muatPertama.current) return;
    muatPertama.current = true;

    let aktif = true;

    (async () => {
      if (!bisaSimpan) {
        if (aktif) setSudahMuat(true);
        return;
      }

      await Promise.resolve();
      if (!aktif) return;

      setMuat(true);
      setGalat(null);

      try {
        const hasil = await listBudgetPlans();
        if (!aktif) return;
        setRencana(Array.isArray(hasil) ? hasil : []);
        setSudahMuat(true);
      } catch (error) {
        if (!aktif) return;
        // Daftar lama tetap ditampilkan; yang gagal hanya pemuatan ulang ini.
        setGalat(teksError(error, "Rencana tersimpan tidak bisa dimuat."));
      } finally {
        if (aktif) setMuat(false);
      }
    })();

    return () => {
      aktif = false;
    };
  }, [bisaSimpan]);

  const simpanRencana = useCallback(async () => {
    setPesan("");

    if (!bisaSimpan) {
      setGalat(PESAN_BELUM_MASUK);
      return;
    }

    if (wishlistKosong) {
      setGalat(PESAN_WISHLIST_KOSONG);
      return;
    }

    setSibuk((sekarang) => ({ ...sekarang, simpan: true }));
    setGalat(null);

    try {
      const dibuat = await createBudgetPlan({
        monthlyIdr: nominalBulanan,
        name: namaRencana || undefined,
        wishlistCount: itemWishlist.length,
      });

      setNamaRencana("");
      setPesan(
        dibuat?.id
          ? `Rencana tersimpan. Server mencatat ${dibuat.months ?? "-"} bulan untuk total ${formatRupiah(dibuat.totalIdr ?? 0)}.`
          : "Rencana tersimpan.",
      );
      onSimpanBerhasil?.(dibuat);
      await muatDaftar({ senyap: true });
    } catch (error) {
      setGalat(teksError(error, "Rencana tidak bisa disimpan."));
    } finally {
      setSibuk((sekarang) => ({ ...sekarang, simpan: false }));
    }
  }, [
    bisaSimpan,
    itemWishlist.length,
    muatDaftar,
    namaRencana,
    nominalBulanan,
    onSimpanBerhasil,
    wishlistKosong,
  ]);

  const ubahNominal = useCallback(
    async (plan) => {
      const planId = plan?.id;
      const teks = editNominal[planId] ?? "";
      const digit = String(teks).replace(/[^\d]/g, "");
      const monthlyIdr = digit ? Number(digit) : Number.NaN;

      setPesan("");
      setGalat(null);

      if (!Number.isInteger(monthlyIdr) || monthlyIdr < 1) {
        setGalat("Nominal bulanan harus bilangan bulat positif (minimal Rp 1).");
        return;
      }

      aturSibukRencana(planId, "perRencana", true);

      try {
        const terbaru = await updateBudgetPlan(planId, { monthlyIdr });
        setRencana((daftar) =>
          daftar.map((item) => (item.id === planId ? { ...item, ...terbaru } : item)),
        );
        setEditNominal((sekarang) => {
          const berikutnya = { ...sekarang };
          delete berikutnya[planId];
          return berikutnya;
        });
        setPesan(
          `Nominal diperbarui. Server mencatat ${terbaru?.months ?? "-"} bulan untuk total ${formatRupiah(terbaru?.totalIdr ?? 0)}.`,
        );
      } catch (error) {
        setGalat(teksError(error, "Nominal tidak bisa diubah."));
      } finally {
        aturSibukRencana(planId, "perRencana", false);
      }
    },
    [aturSibukRencana, editNominal],
  );

  const hapusRencana = useCallback(
    async (plan) => {
      const planId = plan?.id;
      setPesan("");
      setGalat(null);
      aturSibukRencana(planId, "perRencana", true);

      try {
        await deleteBudgetPlan(planId);
        setPenjelasan((sekarang) => {
          const berikutnya = { ...sekarang };
          delete berikutnya[planId];
          return berikutnya;
        });
        setPesan("Rencana dihapus.");
        await muatDaftar({ senyap: true });
      } catch (error) {
        setGalat(teksError(error, "Rencana tidak bisa dihapus."));
      } finally {
        aturSibukRencana(planId, "perRencana", false);
      }
    },
    [aturSibukRencana, muatDaftar],
  );

  const mintaPenjelasan = useCallback(
    async (plan) => {
      const planId = plan?.id;
      setGalat(null);
      // Penjelasan lama dibuang dulu: kegagalan tidak boleh menyisakan teks basi.
      setPenjelasan((sekarang) => {
        if (!sekarang[planId]) return sekarang;
        const berikutnya = { ...sekarang };
        delete berikutnya[planId];
        return berikutnya;
      });
      aturSibukRencana(planId, "penjelasan", true);

      try {
        const hasil = await explainBudgetPlan(planId);
        setPenjelasan((sekarang) => ({ ...sekarang, [planId]: hasil }));
      } catch (error) {
        setGalat(teksError(error, "Penjelasan AI tidak bisa dimuat, coba lagi."));
      } finally {
        aturSibukRencana(planId, "penjelasan", false);
      }
    },
    [aturSibukRencana],
  );

  const terpilihUntukEdit = (plan) =>
    editNominal[plan.id] ?? formatRupiah(plan.monthlyIdr ?? 0, { withPrefix: false });

  const nominalKosong = nominalBulanan < 1;
  const tombolSimpanNonaktif = !bisaSimpan || sibuk.simpan || wishlistKosong || nominalKosong;

  return (
    <section className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-stone-100">Rencana Tersimpan</h2>
        <button
          type="button"
          onClick={() => void muatDaftar()}
          disabled={!bisaSimpan || muat}
          className="rounded-md border border-stone-700 px-2 py-0.5 text-xs font-medium text-stone-300 transition hover:border-stone-500 hover:text-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {muat ? "Memuat…" : "Muat ulang"}
        </button>
      </header>

      {!bisaSimpan && (
        <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          {PESAN_BELUM_MASUK}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          id="nama-rencana"
          type="text"
          value={namaRencana}
          maxLength={80}
          onChange={(event) => setNamaRencana(event.target.value)}
          placeholder="Nama rencana (opsional, maks. 80 karakter)"
          disabled={!bisaSimpan || sibuk.simpan}
          className="flex-1 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none placeholder:text-stone-500 focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="button"
          onClick={() => void simpanRencana()}
          disabled={tombolSimpanNonaktif}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sibuk.simpan ? "Menyimpan…" : "Simpan Rencana"}
        </button>
      </div>

      {wishlistKosong && bisaSimpan && (
        <p className="mt-2 text-xs text-stone-400">{PESAN_WISHLIST_KOSONG}</p>
      )}

      {nominalKosong && bisaSimpan && !wishlistKosong && (
        <p className="mt-2 text-xs text-stone-400">Isi nominal tabungan per bulan dulu untuk menyimpan rencana.</p>
      )}

      {galat && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200"
        >
          <span className="flex-1">{galat}</span>
          <button
            type="button"
            onClick={() => void muatDaftar()}
            disabled={!bisaSimpan || muat}
            className="rounded-md border border-rose-500/50 px-2 py-0.5 text-xs font-medium transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            Coba lagi
          </button>
        </div>
      )}

      {pesan && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200"
        >
          {pesan}
        </p>
      )}

      <div ref={daftarRef} className="mt-4">
        {muat && !sudahMuat ? (
          <p className="text-sm text-stone-400">Memuat rencana tersimpan…</p>
        ) : !bisaSimpan ? (
          <p className="text-sm text-stone-400">
            Masuk dulu untuk melihat rencana yang sudah disimpan di akun.
          </p>
        ) : rencana.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-700 p-4 text-center text-sm text-stone-400">
            Belum ada rencana tersimpan. Atur nominal bulanan lalu klik Simpan Rencana.
          </p>
        ) : (
          <ul className="space-y-3">
            {rencana.map((plan) => {
              const penjelasanPlan = penjelasan[plan.id];
              const sedangUbah = Boolean(sibuk.perRencana[plan.id]);
              const sedangJelas = Boolean(sibuk.penjelasan[plan.id]);
              const tanggalKurs = plan.rateDate
                ? formatTanggal(plan.rateDate)
                : "-";

              return (
                <li
                  key={plan.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/50 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-100">
                        {plan.name || "Rencana tanpa nama"}
                      </p>
                      <p className="text-xs text-stone-500">
                        Total {formatRupiah(plan.totalIdr ?? 0)} · {plan.months ?? "-"} bulan ·{" "}
                        {formatRupiah(plan.monthlyIdr ?? 0)}/bulan
                      </p>
                      <p className="text-xs text-stone-500">
                        Kurs {formatRupiah(plan.rateUsdIdr ?? 0)} / USD ({tanggalKurs})
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="flex flex-1 items-center gap-2 text-xs text-stone-400">
                      <span className="shrink-0">Nominal baru</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={terpilihUntukEdit(plan)}
                        onChange={(event) =>
                          setEditNominal((sekarang) => ({
                            ...sekarang,
                            [plan.id]: event.target.value,
                          }))
                        }
                        disabled={sedangUbah}
                        aria-label={`Nominal baru untuk ${plan.name || "rencana"}`}
                        className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-sm text-stone-100 outline-none focus:border-emerald-500 disabled:opacity-50"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void ubahNominal(plan)}
                        disabled={sedangUbah}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sedangUbah ? "Menyimpan…" : "Ubah Nominal"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void mintaPenjelasan(plan)}
                        disabled={sedangJelas}
                        className="rounded-lg border border-stone-600 px-3 py-1.5 text-xs font-medium text-stone-200 transition hover:border-stone-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sedangJelas ? "Meminta…" : "Penjelasan AI"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void hapusRencana(plan)}
                        disabled={sedangUbah}
                        aria-label={`Hapus ${plan.name || "rencana"}`}
                        className="rounded-lg border border-stone-600 px-3 py-1.5 text-xs font-medium text-stone-300 transition hover:border-rose-400 hover:text-rose-300 disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {penjelasanPlan && (
                    <div className="mt-3 rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                      <p className="text-sm leading-relaxed text-stone-200">
                        {penjelasanPlan.explanation}
                      </p>
                      <p className="mt-2 text-xs text-stone-400">
                        Total {formatRupiah(penjelasanPlan.totalIdr ?? plan.totalIdr ?? 0)} ·{" "}
                        {formatRupiah(penjelasanPlan.monthlyIdr ?? plan.monthlyIdr ?? 0)}/bulan ·{" "}
                        {penjelasanPlan.months ?? plan.months ?? "-"} bulan
                      </p>
                      <p className="text-xs text-stone-500">
                        Kurs {formatRupiah(penjelasanPlan.rateUsdIdr ?? plan.rateUsdIdr ?? 0)} / USD (
                        {penjelasanPlan.rateDate ? formatTanggal(penjelasanPlan.rateDate) : tanggalKurs})
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default SavedPlansCard;

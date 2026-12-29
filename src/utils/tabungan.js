export function hitungBulanMenabung(totalTarget, tabunganPerBulan) {
  const target = Number(totalTarget);
  const perBulan = Number(tabunganPerBulan);

  if (!Number.isFinite(target) || target <= 0) return 0;
  if (!Number.isFinite(perBulan) || perBulan <= 0) return Infinity;

  return Math.ceil(target / perBulan);
}

export function buatTimelineTabungan({
  totalTarget,
  tabunganPerBulan,
  maksBulan = 12,
} = {}) {
  const target = Number(totalTarget) || 0;
  const perBulan = Number(tabunganPerBulan) || 0;

  if (target <= 0 || perBulan <= 0) {
    return [
      {
        bulan: 1,
        terkumpul: 0,
        persen: 0,
        lunas: false,
        sisa: target,
        nominalBulanIni: perBulan,
      },
    ];
  }

  const totalBulan = Math.min(
    Math.ceil(target / perBulan),
    Math.max(1, maksBulan),
  );
  const timeline = [];
  let terkumpul = 0;

  for (let bulan = 1; bulan <= totalBulan; bulan += 1) {
    const sisaSebelumnya = Math.max(target - terkumpul, 0);
    const nominalBulanIni = Math.min(perBulan, sisaSebelumnya);
    terkumpul += nominalBulanIni;
    const lunas = terkumpul >= target;

    timeline.push({
      bulan,
      terkumpul,
      persen: target > 0 ? Math.round((terkumpul / target) * 100) : 0,
      lunas,
      sisa: Math.max(target - terkumpul, 0),
      nominalBulanIni,
    });
  }

  return timeline;
}

export function hitungRingkasanBudget({ totalTarget, tabunganPerBulan } = {}) {
  const target = Number(totalTarget) || 0;
  const perBulan = Number(tabunganPerBulan) || 0;
  const jumlahBulan = hitungBulanMenabung(target, perBulan);
  const totalTerkumpul = jumlahBulan === Infinity ? perBulan : target;

  // Sisa uang pada bulan terakhir: selisih dari nominal penuh dikurangi kebutuhan.
  const sisaTabungan =
    jumlahBulan === Infinity ? 0 : Math.max(jumlahBulan * perBulan - target, 0);

  return { totalWishlist: target, jumlahBulan, totalTerkumpul, sisaTabungan };
}

export function totalHargaGameTerpilih(games = [], rate = 0) {
  // Pembulatan sekali di akhir, sama seperti hitungTotalIdr di backend.
  // Harga rupiah per item (hargaIdr) yang sudah jadi tetap dipakai apa adanya.
  const hargaUsd = [];
  let totalIdrLangsung = 0;

  for (const game of games) {
    if (!game || !game.dipilih) continue;
    if (Number.isFinite(game.hargaIdr)) totalIdrLangsung += Number(game.hargaIdr);
    else if (Number.isFinite(game.hargaUsd)) hargaUsd.push(Number(game.hargaUsd));
  }

  const kurs = Number(rate) || 0;
  const totalUsd = hargaUsd.reduce((jumlah, harga) => jumlah + harga, 0);
  return totalIdrLangsung + Math.round(totalUsd * kurs);
}

/**
 * Total rupiah dari daftar harga USD dengan satu kurs.
 * Pembulatan sekali di akhir, sama seperti backend.
 */
export function hitungTotalIdr(hargaUsd = [], rate = 0) {
  const kurs = Number(rate);
  if (!Number.isFinite(kurs) || kurs <= 0) {
    throw new RangeError("Kurs USD ke IDR harus angka positif.");
  }

  const totalUsd = (Array.isArray(hargaUsd) ? hargaUsd : []).reduce(
    (jumlah, harga) => jumlah + (Number(harga) || 0),
    0,
  );

  return Math.round(totalUsd * kurs);
}

/**
 * Estimasi bulan ala backend: ceil, total 0 memberi 0, nominal tidak valid melempar.
 */
export function hitungEstimasi(totalIdr, monthlyIdr) {
  const total = Number(totalIdr);
  const bulanan = Number(monthlyIdr);

  if (!Number.isInteger(total) || total < 0) {
    throw new RangeError("Total rupiah harus bilangan bulat dan tidak negatif.");
  }

  if (!Number.isInteger(bulanan) || bulanan <= 0) {
    throw new RangeError("Sisihan per bulan harus bilangan bulat positif.");
  }

  if (total === 0) return 0;

  return Math.ceil(total / bulanan);
}

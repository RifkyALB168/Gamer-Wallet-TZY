// File ini sengaja tidak mengimpor apa pun. Tujuannya supaya rumusnya bisa
// dicoba langsung lewat Node atau dijadikan unit test tanpa perlu menyalakan
// Nest dan database.

/**
 * Menjumlahkan harga wishlist (dalam USD) lalu mengubahnya ke rupiah.
 * Pembulatan dilakukan sekali di akhir supaya totalnya sama dengan yang
 * dilihat user di halaman, bukan hasil bulat per item yang bisa selisih.
 */
export function hitungTotalIdr(hargaUsd: number[], rate: number): number {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new RangeError("Kurs USD ke IDR harus angka positif.");
  }

  const totalUsd = hargaUsd.reduce((jumlah, harga) => jumlah + harga, 0);

  return Math.round(totalUsd * rate);
}

/**
 * Menghitung butuh berapa bulan untuk mengumpulkan totalIdr dengan
 * sisihan monthlyIdr tiap bulan. Kalau wishlist kosong (total 0) hasilnya 0,
 * bukan NaN atau tak hingga.
 */
export function hitungEstimasi(totalIdr: number, monthlyIdr: number): number {
  if (!Number.isInteger(totalIdr) || totalIdr < 0) {
    throw new RangeError("Total rupiah harus bilangan bulat dan tidak negatif.");
  }

  if (!Number.isInteger(monthlyIdr) || monthlyIdr <= 0) {
    throw new RangeError("Sisihan per bulan harus bilangan bulat positif.");
  }

  if (totalIdr === 0) {
    return 0;
  }

  // Math.ceil dipakai karena bulan tidak bisa setengah. Sisa berapa pun
  // tetap dihitung satu bulan penuh.
  return Math.ceil(totalIdr / monthlyIdr);
}

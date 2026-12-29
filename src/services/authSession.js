// Sesi login bersama. Token JWT ditulis oleh UI login (#19, di luar cakupan
// halaman ini) ke localStorage dengan kunci di bawah. Halaman Budget Planner
// hanya membaca token itu untuk memanggil API rencana anggaran.
export const SESSION_TOKEN_KEY = "gw:session:token";

/** Storage default browser; null di luar browser (test Node) atau bila akses ditolak. */
function penyimpananDefault() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Baca token sesi dari storage.
 *
 * Format yang diterima, sesuai kontrak untuk #19:
 * - JWT mentah, mis. "eyJhbGciOi..."
 * - JSON {"token": "..."} atau {"accessToken": "..."}
 *
 * Nilai kosong, rusak, atau bukan string dianggap belum masuk.
 *
 * @param {{ getItem: (kunci: string) => string | null } | null} [storage]
 * @returns {string | null} token JWT, atau null bila belum ada sesi
 */
export function getSessionToken(storage = penyimpananDefault()) {
  if (!storage) return null;

  let mentah;
  try {
    mentah = storage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }

  if (typeof mentah !== "string") return null;

  const teks = mentah.trim();
  if (!teks) return null;

  if (teks.startsWith("{")) {
    try {
      const parsed = JSON.parse(teks);
      const token = parsed?.token ?? parsed?.accessToken;
      return typeof token === "string" && token.trim() ? token.trim() : null;
    } catch {
      return null;
    }
  }

  return teks;
}

/**
 * True bila ada token sesi yang bisa dibaca.
 * @param {{ getItem: (kunci: string) => string | null } | null} [storage]
 * @returns {boolean}
 */
export function hasSession(storage) {
  return Boolean(getSessionToken(storage));
}

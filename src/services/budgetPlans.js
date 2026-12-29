import { getAccessToken } from "./authSession.js";

// Base URL API sama seperti src/services/api.js: override lewat
// VITE_API_BASE_URL; di luar Vite (test Node) import.meta.env tidak ada,
// jadi langsung pakai "/api/v1" (prefix global server Nest).
const BASE_URL_DEFAULT = (() => {
  try {
    return import.meta.env?.VITE_API_BASE_URL ?? "/api/v1";
  } catch {
    return "/api/v1";
  }
})();

export const BUDGET_PLANS_BASE_URL = BASE_URL_DEFAULT;
export const PESAN_BELUM_MASUK = "Masuk dulu untuk menyimpan rencana dan penjelasan AI.";
export const PESAN_WISHLIST_KOSONG =
  "Wishlist masih kosong, tambahkan game dulu sebelum menyimpan rencana.";

/** Pesan error dengan status HTTP dari server, supaya UI bisa membedakan 404/502. */
function galatStatus(pesan, status) {
  const error = new Error(pesan);
  error.status = status;
  error.statusCode = status;
  return error;
}

/**
 * Validasi nominal bulanan sebelum request: bilangan bulat positif.
 * @param {unknown} monthlyIdr
 * @returns {number} nominal yang sudah bersih
 */
export function validasiMonthlyIdr(monthlyIdr) {
  if (typeof monthlyIdr === "boolean" || monthlyIdr === null || monthlyIdr === undefined) {
    throw new Error("Nominal bulanan harus bilangan bulat positif (minimal Rp 1).");
  }

  const angka = Number(monthlyIdr);
  if (!Number.isInteger(angka) || angka < 1) {
    throw new Error("Nominal bulanan harus bilangan bulat positif (minimal Rp 1).");
  }

  return angka;
}

/**
 * Normalisasi nama rencana: di-trim, maksimal 80 karakter (sama seperti DTO server).
 * @param {unknown} name
 * @returns {string | undefined} undefined bila nama tidak diberikan
 */
export function normalisasiNama(name) {
  if (name === undefined || name === null) return undefined;

  const teks = String(name).trim();
  if (teks.length > 80) {
    throw new Error("Nama rencana maksimal 80 karakter.");
  }

  return teks;
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** @param {unknown} id @returns {string} id yang sudah bersih */
export function validasiPlanId(id) {
  const teks = typeof id === "string" ? id.trim() : "";
  if (!UUID_V4.test(teks)) {
    throw new Error("ID rencana tidak valid.");
  }
  return teks;
}

/**
 * Jumlah item wishlist yang diketahui dari payload, untuk memblokir simpan
 * saat kosong. undefined berarti pemanggil tidak memberi tahu (tidak diblokir).
 * @param {object} payload
 * @returns {number | undefined}
 */
function jumlahWishlist(payload) {
  if (typeof payload.wishlistCount === "number") return payload.wishlistCount;
  if (typeof payload.wishlistItemCount === "number") return payload.wishlistItemCount;
  if (Array.isArray(payload.items)) return payload.items.length;
  if (Array.isArray(payload.wishlist)) return payload.wishlist.length;
  if (typeof payload.hasWishlist === "boolean") return payload.hasWishlist ? 1 : 0;
  return undefined;
}

/** Ambil pesan dari body error server (Nest: { message } string atau array). */
function pesanDariBody(body, status) {
  const mentah = body?.message ?? body?.error;
  if (Array.isArray(mentah)) return mentah.join(", ");
  if (typeof mentah === "string" && mentah.trim()) return mentah;
  if (typeof body === "string" && body.trim()) return body;
  return `Permintaan gagal (HTTP ${status}).`;
}

async function bacaBody(response) {
  if (response.status === 204) return null;

  if (typeof response.text === "function") {
    const teks = await response.text();
    if (!teks) return null;
    try {
      return JSON.parse(teks);
    } catch {
      return teks;
    }
  }

  if (typeof response.json === "function") {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Satu pintu untuk semua request ke API rencana anggaran.
 *
 * @param {string} path mis. "/budget-plans" atau "/budget-plans/ai/explain"
 * @param {object} [opsi]
 * @param {string} [opsi.method] default "GET"
 * @param {object} [opsi.body] body JSON
 * @param {string | null} [opsi.token] paksa token tertentu; null berarti tanpa token
 * @param {unknown} [opsi.storage] diabaikan; dipertahankan untuk kompatibilitas pemanggil lama
 * @param {typeof fetch} [opsi.fetchImpl] pengganti fetch (test)
 * @param {string} [opsi.baseUrl] override base URL
 * @returns {Promise<any>} body JSON dari server, atau null untuk 204
 */
async function requestBudgetPlans(path, opsi = {}) {
  const {
    method = "GET",
    body,
    token,
    fetchImpl,
    baseUrl = BASE_URL_DEFAULT,
  } = opsi;

  // Token sesi tunggal di authSession.js (main): getAccessToken().
  const tokenAktif = token !== undefined ? token : getAccessToken();
  if (!tokenAktif) {
    throw galatStatus(PESAN_BELUM_MASUK, 401);
  }

  const doFetch = fetchImpl ?? globalThis.fetch;
  if (typeof doFetch !== "function") {
    throw new Error("fetch tidak tersedia di lingkungan ini.");
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${tokenAktif}`,
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const url = `${String(baseUrl).replace(/\/+$/, "")}${path}`;
  const response = await doFetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await bacaBody(response);

  if (!response.ok) {
    // Pesan server diteruskan apa adanya (404 lintas akun, 502 dari Groq/kurs, dst).
    throw galatStatus(pesanDariBody(data, response.status), response.status);
  }

  return data;
}

/**
 * Simpan rencana baru. Server mengambil snapshot seluruh wishlist akun,
 * jadi client hanya mengirim nominal dan nama opsional.
 *
 * @param {{ monthlyIdr: number, name?: string, wishlistCount?: number, wishlistItemCount?: number, items?: Array<unknown>, wishlist?: Array<unknown>, hasWishlist?: boolean }} payload
 * @param {object} [opsi] lihat requestBudgetPlans
 * @returns {Promise<object>} rencana dari server (termasuk totalIdr, months, rateUsdIdr, rateDate)
 */
export async function createBudgetPlan(payload = {}, opsi = {}) {
  const monthlyIdr = validasiMonthlyIdr(payload.monthlyIdr);
  const name = normalisasiNama(payload.name);

  if (jumlahWishlist(payload) === 0) {
    throw new Error(PESAN_WISHLIST_KOSONG);
  }

  const body = { monthlyIdr };
  if (name) body.name = name;

  return requestBudgetPlans("/budget-plans", { method: "POST", body, ...opsi });
}

/** @param {object} [opsi] @returns {Promise<Array<object>>} rencana, terbaru dulu */
export async function listBudgetPlans(opsi = {}) {
  return requestBudgetPlans("/budget-plans", opsi);
}

/**
 * @param {string} id UUID v4 rencana
 * @param {object} [opsi]
 * @returns {Promise<object>}
 */
export async function getBudgetPlan(id, opsi = {}) {
  const planId = validasiPlanId(id);
  return requestBudgetPlans(`/budget-plans/${planId}`, opsi);
}

/**
 * Ubah nominal dan/atau nama. Server menghitung ulang snapshot wishlist
 * setiap update, jadi angka balasan adalah angka terbaru dari server.
 *
 * @param {string} id UUID v4 rencana
 * @param {{ monthlyIdr?: number, name?: string }} payload
 * @param {object} [opsi]
 * @returns {Promise<object>} rencana terbaru dari server
 */
export async function updateBudgetPlan(id, payload = {}, opsi = {}) {
  const planId = validasiPlanId(id);
  const body = {};

  if (payload.monthlyIdr !== undefined) {
    body.monthlyIdr = validasiMonthlyIdr(payload.monthlyIdr);
  }
  if (payload.name !== undefined) {
    // String kosong disengaja dikirim: server mengubahnya menjadi null (tanpa nama).
    body.name = normalisasiNama(payload.name) ?? "";
  }

  return requestBudgetPlans(`/budget-plans/${planId}`, { method: "PATCH", body, ...opsi });
}

/**
 * @param {string} id UUID v4 rencana
 * @param {object} [opsi]
 * @returns {Promise<true>}
 */
export async function deleteBudgetPlan(id, opsi = {}) {
  const planId = validasiPlanId(id);
  await requestBudgetPlans(`/budget-plans/${planId}`, { method: "DELETE", ...opsi });
  return true;
}

/**
 * Minta penjelasan AI (Groq di server) untuk satu rencana tersimpan.
 * Angka pada balasan diambil server dari database, bukan dari teks LLM.
 *
 * @param {string} planId UUID v4 rencana
 * @param {object} [opsi]
 * @returns {Promise<{ explanation: string, totalIdr: number, monthlyIdr: number, months: number, rateUsdIdr: number | string, rateDate: string }>}
 */
export async function explainBudgetPlan(planId, opsi = {}) {
  const id = validasiPlanId(planId);
  return requestBudgetPlans("/budget-plans/ai/explain", {
    method: "POST",
    body: { planId: id },
    ...opsi,
  });
}

export const budgetPlansService = {
  create: createBudgetPlan,
  list: listBudgetPlans,
  get: getBudgetPlan,
  update: updateBudgetPlan,
  remove: deleteBudgetPlan,
  explain: explainBudgetPlan,
};

export default budgetPlansService;

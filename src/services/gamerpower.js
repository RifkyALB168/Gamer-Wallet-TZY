import { apiRequest } from "./api.js";

/** Giveaway aktif dari feed GamerPower di backend. */
export async function getGiveaways({ signal } = {}) {
  const data = await apiRequest("/giveaways", { signal });
  // Berjaga bila yang membalas bukan backend, misalnya proxy yang salah arah.
  if (!Array.isArray(data)) throw new Error("Format data giveaway tidak sesuai.");
  return data;
}

import { apiRequest } from "./api.js";

/** Meminta ringkasan AI untuk deal dan giveaway aktif Home (butuh sesi login). */
export function requestHomeSummary(token, signal) {
  return apiRequest("/profiles/ai/home-summary", {
    method: "POST",
    token,
    signal,
    timeoutMs: 12000,
  });
}

import { apiRequest } from "./api.js";

// Server bisa menunggu GamerPower (5 detik) lalu Groq (8 detik).
const TIMEOUT_MS = 15000;

export function getGiveawayPicks({ token, platform, type, signal }) {
  return apiRequest("/giveaway-bookmarks/ai/picks", {
    method: "POST",
    body: {
      ...(platform !== "all" && { platform }),
      ...(type !== "all" && { type }),
    },
    token,
    signal,
    timeoutMs: TIMEOUT_MS,
  });
}

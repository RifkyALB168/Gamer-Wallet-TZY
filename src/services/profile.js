import { apiRequest } from "./api.js";

export const PROFILE_PLATFORMS = [
  { slug: "pc", label: "PC (Umum)" },
  { slug: "steam", label: "Steam" },
  { slug: "epic-games-store", label: "Epic Games Store" },
  { slug: "gog", label: "GOG" },
  { slug: "ubisoft", label: "Ubisoft Connect" },
  { slug: "origin", label: "EA / Origin" },
  { slug: "battlenet", label: "Battle.net" },
  { slug: "itchio", label: "itch.io" },
];

export const MIN_PRICE_IDR = 1_000;
export const MAX_PRICE_IDR = 50_000_000;

export function fetchMyProfile(token, signal) {
  return apiRequest("/profiles/me", { token, signal });
}

export function createMyProfile(token, payload) {
  return apiRequest("/profiles", { method: "POST", token, body: payload });
}

export function updateMyProfile(token, payload) {
  return apiRequest("/profiles/me", { method: "PATCH", token, body: payload });
}

export function deleteMyProfile(token) {
  return apiRequest("/profiles/me", { method: "DELETE", token });
}

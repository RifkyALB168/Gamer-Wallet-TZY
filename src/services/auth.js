import { apiRequest } from "./api.js";

export function registerAccount({ email, password }) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: { email: email.trim(), password },
  });
}

export function loginAccount({ email, password }) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: { email: email.trim(), password },
  });
}

export function fetchCurrentUser(token, signal) {
  return apiRequest("/auth/me", { token, signal });
}

/** Mengubah details validasi DTO backend menjadi peta { [field]: pesan }. */
export function extractFieldErrors(error) {
  if (!Array.isArray(error?.details)) return {};
  const map = {};
  for (const item of error.details) {
    if (item?.field && Array.isArray(item.messages) && item.messages.length > 0 && !map[item.field]) {
      map[item.field] = item.messages[0];
    }
  }
  return map;
}

/** Mencegah open redirect ke URL eksternal. */
export function safeRedirectPath(candidate, fallback = "/") {
  if (typeof candidate !== "string") return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  return candidate;
}

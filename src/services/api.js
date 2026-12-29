import { clearAccessToken, getAccessToken } from "./authSession.js";

const API_BASE = (import.meta.env?.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = "GET", body, token, signal, timeoutMs = 10000 } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(API_BASE + path, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });

  if (response.status === 401 && token && getAccessToken() === token) clearAccessToken();

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const message = Array.isArray(error?.message) ? error.message.join(" ") : error?.message;
    throw new ApiError(response.status, message || "Permintaan ke server gagal.", error?.code, error?.details);
  }

  return response.status === 204 ? undefined : response.json();
}

export const JWT_ISSUER = "gamer-wallet-tzy-api";
export const JWT_AUDIENCE = "gamer-wallet-tzy-web";

const DEFAULT_TTL_SECONDS = 15 * 60;
const MAX_TTL_SECONDS = 24 * 60 * 60;

/** Masa berlaku access token dalam detik, disetel lewat JWT_TTL_SECONDS (default 900). */
export function accessTokenTtlSeconds() {
  const raw = process.env.JWT_TTL_SECONDS;
  if (!raw) return DEFAULT_TTL_SECONDS;
  const ttl = Number(raw);
  if (!Number.isSafeInteger(ttl) || ttl < 60 || ttl > MAX_TTL_SECONDS) {
    throw new Error(`JWT_TTL_SECONDS harus bilangan bulat 60-${MAX_TTL_SECONDS}.`);
  }
  return ttl;
}

/**
 * Membaca CORS_ORIGINS (dipisah koma), misalnya:
 * CORS_ORIGINS=https://gamer-wallet-tzy.vercel.app,http://localhost:5173
 * Origin yang tidak terdaftar tidak mendapat header CORS sehingga browser memblokirnya.
 */
export function parseCorsOrigins(raw = process.env.CORS_ORIGINS ?? "") {
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    .map((origin) => {
      const url = new URL(origin);
      if (url.origin !== origin) throw new Error(`CORS_ORIGINS berisi origin tidak valid: ${origin}`);
      return origin;
    });
}

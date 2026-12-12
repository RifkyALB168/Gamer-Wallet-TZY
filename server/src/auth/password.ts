import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Format hash: scrypt$N$r$p$saltBase64$hashBase64
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function derive(password: string, salt: Buffer, options: ScryptOptions, keyLength: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, keyLength, { ...options, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(SALT_LENGTH);
  const key = await derive(password, salt, { N, r: R, p: P }, KEY_LENGTH);
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, n, r, p, saltText, keyText] = stored.split("$");
  if (scheme !== "scrypt" || !saltText || !keyText) return false;

  const expected = Buffer.from(keyText, "base64");
  const actual = await derive(password, Buffer.from(saltText, "base64"), {
    N: Number(n), r: Number(r), p: Number(p),
  }, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Hash tetap untuk menyamakan waktu respons saat email tidak terdaftar.
export const DUMMY_PASSWORD_HASH = hashPassword(randomBytes(32).toString("hex"));

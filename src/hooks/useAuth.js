import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { fetchCurrentUser } from "../services/auth.js";
import { clearAccessToken, getAccessToken, setAccessToken, subscribeSession } from "../services/authSession.js";

// Cache per token agar Navbar dan halaman lain tidak memanggil /auth/me dua kali bersamaan.
const userCache = new Map();
const inflightMe = new Map();

function loadUser(token, { force = false } = {}) {
  if (!force && userCache.has(token)) return Promise.resolve(userCache.get(token));
  if (!force && inflightMe.has(token)) return inflightMe.get(token);

  const pending = fetchCurrentUser(token)
    .then((user) => {
      userCache.set(token, user);
      return user;
    })
    .finally(() => {
      inflightMe.delete(token);
    });

  inflightMe.set(token, pending);
  return pending;
}

/** Dipakai setelah login/register berhasil agar sesi langsung terisi tanpa fetch ulang. */
export function startAuthSession(session) {
  if (!session?.accessToken) return;
  if (session.user) userCache.set(session.accessToken, session.user);
  setAccessToken(session.accessToken);
}

export function endAuthSession() {
  userCache.clear();
  clearAccessToken();
}

export function useAuth() {
  const token = useSyncExternalStore(subscribeSession, getAccessToken);
  const [result, setResult] = useState(() => ({
    token,
    user: token ? userCache.get(token) ?? null : null,
    error: null,
  }));
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!token) return;
    if (reloadCount === 0 && userCache.has(token)) return;

    let cancelled = false;
    loadUser(token, { force: reloadCount > 0 }).then(
      (user) => {
        if (!cancelled) setResult({ token, user, error: null });
      },
      (err) => {
        if (!cancelled) {
          setResult({
            token,
            user: null,
            error: err?.message || "Gagal memuat informasi akun.",
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [token, reloadCount]);

  const refresh = useCallback(() => {
    if (!token) return;
    userCache.delete(token);
    setResult({ token: null, user: null, error: null });
    setReloadCount((n) => n + 1);
  }, [token]);

  const logout = useCallback(() => {
    endAuthSession();
    setResult({ token: null, user: null, error: null });
  }, []);

  if (!token) {
    return { token: null, user: null, status: "guest", error: null, refresh, logout };
  }

  const cached = userCache.get(token) ?? (result.token === token ? result.user : null);
  if (cached) {
    return { token, user: cached, status: "authenticated", error: null, refresh, logout };
  }

  if (result.token === token && result.error) {
    return { token, user: null, status: "error", error: result.error, refresh, logout };
  }

  return { token, user: null, status: "loading", error: null, refresh, logout };
}

import { useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, apiRequest } from "../services/api.js";
import { getAccessToken, subscribeSession } from "../services/authSession.js";

const PATH = "/giveaway-bookmarks";
const awal = { token: null, items: [], status: "loading", error: null, busyId: null, actionError: null };

function pesanError(error, fallback) {
  return error instanceof ApiError && error.status < 500 ? error.message : fallback;
}

/** Bookmark giveaway milik akun yang sedang login. Status: guest, loading, ready, atau error. */
export function useGiveawayBookmarks() {
  const token = useSyncExternalStore(subscribeSession, getAccessToken);
  const [state, setState] = useState(awal);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    apiRequest(PATH, { token, signal: controller.signal }).then(
      (items) => {
        if (!controller.signal.aborted) setState({ ...awal, token, items, status: "ready" });
      },
      (error) => {
        if (controller.signal.aborted) return;
        setState({
          ...awal, token, status: "error",
          error: pesanError(error, "Bookmark gagal dimuat. Coba lagi."),
        });
      },
    );
    return () => controller.abort();
  }, [token, retryKey]);

  // Data akun sebelumnya langsung diabaikan begitu sesi berganti.
  const current = state.token === token ? state : awal;
  const status = token ? current.status : "guest";

  const update = (change) =>
    setState((prev) => (prev.token === token ? { ...prev, ...change(prev) } : prev));

  async function run(busyId, action) {
    if (status !== "ready" || current.busyId !== null) return;
    update(() => ({ busyId, actionError: null }));
    try {
      const change = await action();
      update((prev) => ({ items: change(prev.items) }));
    } catch (error) {
      update(() => ({ actionError: pesanError(error, "Perubahan bookmark gagal disimpan. Coba lagi.") }));
      // Daftar sudah berubah dari tab atau perangkat lain, jadi dimuat ulang.
      if (error.status === 409 || error.status === 404) muatUlang();
    } finally {
      update(() => ({ busyId: null }));
    }
  }

  function muatUlang() {
    setRetryKey((value) => value + 1);
  }

  const simpan = (giveawayId) => run(giveawayId, async () => {
    const item = await apiRequest(PATH, { method: "POST", body: { giveawayId }, token });
    return (items) => [item, ...items];
  });

  const ubahStatus = (bookmark, statusBaru) => run(bookmark.giveawayId, async () => {
    const changed = await apiRequest(`${PATH}/${bookmark.id}`, {
      method: "PATCH", body: { status: statusBaru }, token,
    });
    return (items) => items.map((item) => (item.id === changed.id ? changed : item));
  });

  const hapus = (bookmark) => run(bookmark.giveawayId, async () => {
    await apiRequest(`${PATH}/${bookmark.id}`, { method: "DELETE", token });
    return (items) => items.filter((item) => item.id !== bookmark.id);
  });

  return { ...current, token, status, simpan, ubahStatus, hapus, muatUlang };
}

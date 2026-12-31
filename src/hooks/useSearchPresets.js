import { useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, apiRequest } from "../services/api.js";
import { getAccessToken, subscribeSession } from "../services/authSession.js";

const PATH = "/search-presets";

function pesan(error, fallback) {
  return error instanceof ApiError && error.status < 500 ? error.message : fallback;
}

export function useSearchPresets() {
  const token = useSyncExternalStore(subscribeSession, getAccessToken);
  // Data disimpan bersama token pemiliknya, supaya akun lain tidak melihat daftar lama.
  const [data, setData] = useState({ token: null, presets: [], status: "loading", error: null });
  const [percobaan, setPercobaan] = useState(0);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    apiRequest(`${PATH}?limit=50`, { token, signal: controller.signal })
      .then((res) => {
        if (!Array.isArray(res?.items)) throw new Error("Respons preset tidak valid.");
        if (!controller.signal.aborted) {
          setData({ token, presets: res.items, status: "ready", error: null });
        }
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        const error = pesan(e, "Preset gagal dimuat. Coba lagi.");
        setData({ token, presets: [], status: "error", error });
      });

    return () => controller.abort();
  }, [token, percobaan]);

  // status "idle" dan "loading" diturunkan dari token, tanpa setState di dalam effect.
  const milikSaya = Boolean(token) && data.token === token;
  const presets = milikSaya ? data.presets : [];
  const status = !token ? "idle" : milikSaya ? data.status : "loading";
  const error = milikSaya ? data.error : null;

  const setPresets = (ubah) =>
    setData((lama) => (lama.token === token ? { ...lama, presets: ubah(lama.presets) } : lama));

  const retry = () => {
    setData((lama) => ({ ...lama, token: null }));
    setPercobaan((n) => n + 1);
  };

  async function run(action) {
    if (!token || busy) return false;
    setBusy(true);
    setActionError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setActionError(pesan(e, "Perubahan preset gagal disimpan. Coba lagi."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const create = (data) =>
    run(async () => {
      const item = await apiRequest(PATH, { method: "POST", body: data, token });
      setPresets((list) => [item, ...list]);
    });

  const rename = (id, name) =>
    run(async () => {
      const item = await apiRequest(`${PATH}/${id}`, { method: "PATCH", body: { name }, token });
      setPresets((list) => list.map((p) => (p.id === id ? item : p)));
    });

  const remove = (id) =>
    run(async () => {
      try {
        await apiRequest(`${PATH}/${id}`, { method: "DELETE", token });
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 404)) throw e;
      }
      setPresets((list) => list.filter((p) => p.id !== id));
    });

  return {
    loggedIn: Boolean(token),
    presets,
    status,
    error,
    actionError,
    busy,
    retry,
    create,
    rename,
    remove,
  };
}
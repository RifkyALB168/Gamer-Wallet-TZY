import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, apiRequest } from "../services/api.js";
import { getAccessToken, subscribeSession } from "../services/authSession.js";

const PATH = "/search-presets";

function pesan(error, fallback) {
  return error instanceof ApiError && error.status < 500 ? error.message : fallback;
}

export function useSearchPresets() {
  const token = useSyncExternalStore(subscribeSession, getAccessToken);
  const [presets, setPresets] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (signal) => {
      if (!token) {
        setPresets([]);
        setStatus("idle");
        return;
      }
      setStatus("loading");
      setError(null);
      try {
        const res = await apiRequest(`${PATH}?limit=50`, { token, signal });
        if (!Array.isArray(res?.items)) throw new Error("Respons preset tidak valid.");
        setPresets(res.items);
        setStatus("ready");
      } catch (e) {
        if (signal?.aborted) return;
        setError(pesan(e, "Preset gagal dimuat. Coba lagi."));
        setStatus("error");
      }
    },
    [token],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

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
    retry: () => load(),
    create,
    rename,
    remove,
  };
}
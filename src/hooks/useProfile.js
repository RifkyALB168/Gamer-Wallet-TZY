import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ApiError } from "../services/api.js";
import { getAccessToken, subscribeSession } from "../services/authSession.js";
import { createMyProfile, deleteMyProfile, fetchMyProfile, updateMyProfile } from "../services/profile.js";

/**
 * Mengelola profil pemain milik akun aktif.
 * Status: "guest" | "loading" | "empty" | "ready" | "error".
 */
export function useProfile() {
  const token = useSyncExternalStore(subscribeSession, getAccessToken);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(null);
  const [state, setState] = useState({
    token: null,
    version: -1,
    status: "empty",
    profile: null,
    error: null,
  });

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    fetchMyProfile(token, controller.signal).then(
      (profile) => {
        if (!controller.signal.aborted) {
          setState({ token, version, status: "ready", profile, error: null });
        }
      },
      (err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 404) {
          setState({ token, version, status: "empty", profile: null, error: null });
          return;
        }
        setState({
          token,
          version,
          status: "error",
          profile: null,
          error: err?.message || "Gagal memuat profil pemain.",
        });
      },
    );

    return () => controller.abort();
  }, [token, version]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const create = useCallback(
    async (payload) => {
      if (!token) throw new ApiError(401, "Silakan masuk terlebih dahulu.");
      setBusy("create");
      try {
        const created = await createMyProfile(token, payload);
        setState({ token, version, status: "ready", profile: created, error: null });
        return created;
      } finally {
        setBusy(null);
      }
    },
    [token, version],
  );

  const update = useCallback(
    async (payload) => {
      if (!token) throw new ApiError(401, "Silakan masuk terlebih dahulu.");
      setBusy("update");
      try {
        const updated = await updateMyProfile(token, payload);
        setState({ token, version, status: "ready", profile: updated, error: null });
        return updated;
      } finally {
        setBusy(null);
      }
    },
    [token, version],
  );

  const remove = useCallback(async () => {
    if (!token) throw new ApiError(401, "Silakan masuk terlebih dahulu.");
    setBusy("delete");
    try {
      await deleteMyProfile(token);
      setState({ token, version, status: "empty", profile: null, error: null });
    } finally {
      setBusy(null);
    }
  }, [token, version]);

  if (!token) {
    return { status: "guest", profile: null, error: null, busy: null, refresh, create, update, remove };
  }

  const synced = state.token === token && state.version === version;
  return {
    status: synced ? state.status : "loading",
    profile: synced ? state.profile : null,
    error: synced ? state.error : null,
    busy,
    refresh,
    create,
    update,
    remove,
  };
}

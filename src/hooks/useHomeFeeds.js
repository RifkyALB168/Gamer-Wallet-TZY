import { useCallback, useEffect, useState } from "react";
import { fetchDeals } from "../services/cheapshark";
import { getGiveaways } from "../services/gamerpower";

/**
 * Mengambil feed deal CheapShark dan giveaway GamerPower secara terpisah.
 * Kegagalan satu feed tidak mengosongkan feed lainnya.
 */
export function useHomeFeeds() {
  const [dealsVersion, setDealsVersion] = useState(0);
  const [dealsState, setDealsState] = useState({
    version: -1,
    status: "loading",
    items: [],
    error: "",
  });

  const [giveawaysVersion, setGiveawaysVersion] = useState(0);
  const [giveawaysState, setGiveawaysState] = useState({
    version: -1,
    status: "loading",
    items: [],
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchDeals({ sortBy: "Deal Rating" }, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) {
          setDealsState({ version: dealsVersion, status: "ready", items, error: "" });
        }
      },
      (err) => {
        if (!controller.signal.aborted) {
          setDealsState({
            version: dealsVersion,
            status: "error",
            items: [],
            error: err?.message || "Gagal memuat daftar diskon dari CheapShark.",
          });
        }
      },
    );
    return () => controller.abort();
  }, [dealsVersion]);

  useEffect(() => {
    const controller = new AbortController();
    getGiveaways({ signal: controller.signal }).then(
      (items) => {
        if (!controller.signal.aborted) {
          setGiveawaysState({ version: giveawaysVersion, status: "ready", items, error: "" });
        }
      },
      (err) => {
        if (!controller.signal.aborted) {
          setGiveawaysState({
            version: giveawaysVersion,
            status: "error",
            items: [],
            error: err?.message || "Gagal memuat daftar game gratis dari server.",
          });
        }
      },
    );
    return () => controller.abort();
  }, [giveawaysVersion]);

  const retryDeals = useCallback(() => setDealsVersion((v) => v + 1), []);
  const retryGiveaways = useCallback(() => setGiveawaysVersion((v) => v + 1), []);

  const dealsSynced = dealsState.version === dealsVersion;
  const giveawaysSynced = giveawaysState.version === giveawaysVersion;

  return {
    deals: {
      status: dealsSynced ? dealsState.status : "loading",
      items: dealsSynced ? dealsState.items : [],
      error: dealsSynced ? dealsState.error : "",
      retry: retryDeals,
    },
    giveaways: {
      status: giveawaysSynced ? giveawaysState.status : "loading",
      items: giveawaysSynced ? giveawaysState.items : [],
      error: giveawaysSynced ? giveawaysState.error : "",
      retry: retryGiveaways,
    },
  };
}

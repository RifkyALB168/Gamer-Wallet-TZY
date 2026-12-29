import type { GiveawayResponse } from "./giveaways.dto";

// Nilai yang sama dipakai pilihan filter di src/pages/FreeGames.jsx.
export const GIVEAWAY_PLATFORMS = [
  "pc", "steam", "epic games store", "gog", "playstation 4", "playstation 5", "xbox one",
  "xbox series x|s", "nintendo switch", "android", "ios", "drm-free", "itch.io",
];
export const GIVEAWAY_TYPES = ["game", "loot", "dlc", "beta"];

// GamerPower memakai nama tipe lain untuk sebagian kategori.
const TYPE_ALIASES: Record<string, string[]> = {
  loot: ["loot", "other"],
  beta: ["beta", "early access"],
};

export function matchesFilter(
  giveaway: Pick<GiveawayResponse, "platforms" | "type">,
  { platform, type }: { platform?: string; type?: string },
) {
  const platforms = giveaway.platforms.toLowerCase().split(",").map((name) => name.trim());
  return (!platform || platforms.includes(platform))
    && (!type || (TYPE_ALIASES[type] ?? [type]).includes(giveaway.type.toLowerCase()));
}

import type { Item } from "./gear";
import type { WeatherSummary } from "./weather";

export type Suggestion = { item_id: string; quantity: number; reason: string };

/** Thresholds used for clothing suggestions. */
export const MID_LAYER_BELOW_C = 10;
export const INSULATION_BELOW_C = 3;
export const ACCESSORY_BELOW_C = 5;
export const RAIN_MM = 1;
export const STRONG_WIND_KMH = 30;

type Clothing = Pick<
  Item,
  "id" | "category" | "status" | "layer_type" | "temp_min" | "temp_max" | "waterproof" | "windproof" | "per_day"
>;

const fmt = (n: number) => `${Math.round(n)}°C`;

/** Best item of a layer for a target low temperature: warm enough, but not overkill. */
function bestFor(items: Clothing[], cold: number): Clothing | undefined {
  const covering = items.filter((i) => i.temp_min == null || Number(i.temp_min) <= cold);
  if (covering.length) {
    return covering.sort((a, b) => Number(b.temp_min ?? -99) - Number(a.temp_min ?? -99))[0];
  }
  return [...items].sort((a, b) => Number(a.temp_min ?? 99) - Number(b.temp_min ?? 99))[0];
}

export function suggestClothing(items: Clothing[], s: WeatherSummary, days: number): Suggestion[] {
  if (!s.anyAvailable || !s.coldest) return [];
  const pool = items.filter((i) => i.status === "active" && (i.category === "clothing" || i.category === "footwear"));
  const out = new Map<string, Suggestion>();
  const add = (i: Clothing | undefined, reason: string, qty = 1) => {
    if (!i) return;
    const prev = out.get(i.id);
    if (prev) prev.reason = `${prev.reason}; ${reason}`;
    else out.set(i.id, { item_id: i.id, quantity: qty, reason });
  };
  const cold = s.coldest.value;
  const coldReason = `Low of ${fmt(cold)} on day ${s.coldest.day}`;
  const byLayer = (l: string) => pool.filter((i) => i.layer_type === l && !i.per_day);

  // Per-day items (socks, base layers…)
  for (const i of pool.filter((x) => x.per_day)) {
    const fits =
      (i.temp_min == null || Number(i.temp_min) <= (s.warmest?.value ?? cold)) &&
      (i.temp_max == null || Number(i.temp_max) >= cold);
    if (fits) add(i, `1 per day × ${days} day${days > 1 ? "s" : ""}`, days);
  }

  // Base layer: always, unless covered by a per-day base
  if (![...out.keys()].some((id) => pool.find((p) => p.id === id)?.layer_type === "base")) {
    add(bestFor(byLayer("base"), cold), coldReason);
  }
  if (cold < MID_LAYER_BELOW_C) add(bestFor(byLayer("mid"), cold), coldReason);
  if (cold < INSULATION_BELOW_C) add(bestFor(byLayer("insulation"), cold), coldReason);

  // Warm end: something that breathes on the warmest day
  if (s.warmest && s.warmest.value >= 20) {
    const light = pool
      .filter((i) => (i.layer_type === "base" || i.layer_type === "mid") && !i.per_day)
      .filter((i) => i.temp_max != null && Number(i.temp_max) >= s.warmest!.value)
      .sort((a, b) => Number(a.temp_max) - Number(b.temp_max))[0];
    add(light, `High of ${fmt(s.warmest.value)} on day ${s.warmest.day}`);
  }

  if (s.wettest && s.wettest.value >= RAIN_MM) {
    const shells = pool.filter((i) => i.waterproof && i.layer_type === "shell");
    const any = shells.length ? shells : pool.filter((i) => i.waterproof && i.layer_type !== "accessory");
    const what = s.wettest.snow > 0 ? "Snow" : "Rain";
    add(bestFor(any, cold), `${what} expected on day ${s.wettest.day}`);
  }

  if (s.windiest && s.windiest.value >= STRONG_WIND_KMH) {
    const reason = `Wind up to ${Math.round(s.windiest.value)} km/h on day ${s.windiest.day}`;
    const already = [...out.keys()].map((id) => pool.find((p) => p.id === id)!).find((i) => i?.windproof);
    if (already) add(already, reason);
    else add(bestFor(pool.filter((i) => i.windproof && i.layer_type !== "accessory"), cold), reason);
  }

  if (cold < ACCESSORY_BELOW_C) {
    for (const i of byLayer("accessory")) {
      if (i.temp_min == null || Number(i.temp_min) <= cold) add(i, coldReason);
    }
  }

  return [...out.values()];
}

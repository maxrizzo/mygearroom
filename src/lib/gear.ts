import type { Database } from "@/integrations/supabase/types";

export type Item = Database["public"]["Tables"]["items"]["Row"];
export type ItemInsert = Database["public"]["Tables"]["items"]["Insert"];
export type Template = Database["public"]["Tables"]["trip_templates"]["Row"];
export type TemplateItem = Database["public"]["Tables"]["template_items"]["Row"];
export type Trip = Database["public"]["Tables"]["trips"]["Row"];
export type TripItem = Database["public"]["Tables"]["trip_items"]["Row"];

export const SPORTS = [
  "hiking",
  "backpacking",
  "scrambling",
  "rock climbing",
  "mountaineering",
  "ski touring",
  "resort skiing",
  "trail running",
  "camping",
] as const;
export type Sport = (typeof SPORTS)[number];

export const CATEGORIES = [
  "shelter",
  "sleep",
  "cooking",
  "clothing",
  "footwear",
  "climbing hardware",
  "climbing soft goods",
  "ski gear",
  "avalanche safety",
  "navigation",
  "electronics",
  "first aid",
  "consumables",
  "other",
] as const;

export const STATUSES = ["active", "needs repair", "retired"] as const;
export const LAYER_TYPES = ["base", "mid", "insulation", "shell", "accessory"] as const;
export type LayerType = (typeof LAYER_TYPES)[number];

export type GearFilter = { q?: string; sport?: string | null; category?: string; status?: string };

/**
 * Gear wall filtering. `status` "visible" (the default) hides retired gear; "all"
 * shows retired too; any real status shows only that one.
 */
export function filterItems<T extends Pick<Item, "name" | "brand" | "model" | "storage_location" | "status" | "sports" | "category">>(
  items: T[],
  f: GearFilter = {},
): T[] {
  const s = (f.q ?? "").trim().toLowerCase();
  const status = f.status ?? "visible";
  return items.filter((i) => {
    if (status === "visible" ? i.status === "retired" : status !== "all" && i.status !== status) return false;
    if (f.sport && !i.sports.includes(f.sport)) return false;
    if (f.category && f.category !== "all" && i.category !== f.category) return false;
    if (s && ![i.name, i.brand, i.model, i.storage_location].some((x) => x?.toLowerCase().includes(s))) return false;
    return true;
  });
}

export const isClothing = (category: string) => category === "clothing" || category === "footwear";

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatWeight(g: number) {
  if (g >= 1000) return `${(g / 1000).toFixed(2)} kg`;
  return `${Math.round(g)} g`;
}

export function tripDays(start: string, end: string) {
  const ms = new Date(end + "T00:00:00Z").getTime() - new Date(start + "T00:00:00Z").getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

/** Age and remaining life of an item, in whole months. */
export function itemHealth(item: Pick<Item, "purchase_date" | "manufacture_date" | "retirement_date">, now = new Date()) {
  const origin = item.manufacture_date ?? item.purchase_date;
  const months = (a: Date, b: Date) =>
    (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0);
  const ageMonths = origin ? months(new Date(origin), now) : null;
  const remainingMonths = item.retirement_date ? months(now, new Date(item.retirement_date)) : null;
  const pastRetirement = item.retirement_date ? new Date(item.retirement_date) < now : false;
  return { ageMonths, remainingMonths, pastRetirement };
}

export function formatMonths(m: number) {
  const a = Math.abs(m);
  const y = Math.floor(a / 12);
  const mo = a % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? "s" : ""}`);
  if (mo || !y) parts.push(`${mo} mo`);
  return parts.join(" ");
}

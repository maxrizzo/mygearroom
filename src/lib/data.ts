import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cached, readCache } from "./offline";
import type { Item, Template, TemplateItem, Trip, TripItem } from "./gear";
import type { Suggestion } from "./suggest";

export type ItemWithPhoto = Item & { photo_url: string | null };

export type AccountProfile = { id: string; display_name: string; avatar_path: string | null; avatar_url: string | null; email: string };
export const profileKey = ["account-profile"];
export function useProfile() {
  return useQuery({
    queryKey: profileKey,
    queryFn: () => cached("account-profile", async (): Promise<AccountProfile> => {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth.user) throw new Error("Please sign in again.");
      const { data: row, error } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (error) throw error;
      if (!row) throw new Error("Profile not found.");
      let avatar_url: string | null = null;
      if (row.avatar_path) {
        const signed = await supabase.storage.from("gear-photos").createSignedUrl(row.avatar_path, 21600);
        avatar_url = signed.data?.signedUrl ?? null;
      }
      return { ...row, avatar_url, email: auth.user.email ?? "" };
    }),
    staleTime: 60_000,
  });
}

export async function saveProfile(id: string, displayName: string, avatarPath: string | null) {
  must(await supabase.from("profiles").update({ display_name: displayName.trim(), avatar_path: avatarPath }).eq("id", id).select().single());
}

function must<T>(r: { data: T | null; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data as T;
}

async function signPhotos(items: Item[]): Promise<ItemWithPhoto[]> {
  const paths = items.map((i) => i.photo_path).filter(Boolean) as string[];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from("gear-photos").createSignedUrls(paths, 60 * 60 * 6);
    data?.forEach((d) => d.path && d.signedUrl && urls.set(d.path, d.signedUrl));
  }
  return items.map((i) => ({ ...i, photo_url: i.photo_path ? (urls.get(i.photo_path) ?? null) : null }));
}

export const itemsKey = ["items"];
export function useItems() {
  return useQuery({
    queryKey: itemsKey,
    queryFn: () =>
      cached("items", async () =>
        signPhotos(must(await supabase.from("items").select("*").order("name"))),
      ),
    initialData: () => readCache<ItemWithPhoto[]>("items"),
    initialDataUpdatedAt: 0,
    staleTime: 60_000,
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: ["templates"],
    queryFn: () =>
      cached("templates", async () => {
        const t = must(await supabase.from("trip_templates").select("*").order("name")) as Template[];
        const ti = must(await supabase.from("template_items").select("*")) as TemplateItem[];
        return t.map((x) => ({ ...x, items: ti.filter((i) => i.template_id === x.id) }));
      }),
  });
}

export function useTrips() {
  return useQuery({
    queryKey: ["trips"],
    queryFn: () =>
      cached("trips", async () =>
        must(await supabase.from("trips").select("*").order("start_date", { ascending: false })) as Trip[],
      ),
    initialData: () => readCache<Trip[]>("trips"),
    initialDataUpdatedAt: 0,
  });
}

export type TripBundle = { trip: Trip; tripItems: TripItem[] };
export function useTrip(id: string) {
  return useQuery({
    queryKey: ["trip", id],
    queryFn: () =>
      cached(`trip:${id}`, async () => {
        const trip = must(await supabase.from("trips").select("*").eq("id", id).single()) as Trip;
        const tripItems = must(await supabase.from("trip_items").select("*").eq("trip_id", id)) as TripItem[];
        return { trip, tripItems } as TripBundle;
      }),
    initialData: () => readCache<TripBundle>(`trip:${id}`),
    initialDataUpdatedAt: 0,
  });
}

export async function uploadPhoto(file: File) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in again.");
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("gear-photos").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

/** Copy the template's "always" items into a trip's packing list. */
export async function seedFromTemplate(tripId: string, templateId: string) {
  const ti = must(
    await supabase.from("template_items").select("*").eq("template_id", templateId).eq("mode", "always"),
  ) as TemplateItem[];
  const items = must(await supabase.from("items").select("id,quantity").in("id", ti.map((t) => t.item_id)));
  if (!ti.length) return;
  const qty = new Map((items as { id: string; quantity: number }[]).map((i) => [i.id, i.quantity]));
  must(
    await supabase.from("trip_items").upsert(
      ti.map((t) => ({ trip_id: tripId, item_id: t.item_id, quantity: qty.get(t.item_id) ?? 1, source: "template" })),
      { onConflict: "trip_id,item_id", ignoreDuplicates: true },
    ),
  );
}

/**
 * Merge new clothing suggestions into a packing list without overwriting
 * confirmed choices or suggestions the user removed.
 */
export async function syncSuggestions(tripId: string, existing: TripItem[], next: Suggestion[]) {
  const byItem = new Map(existing.map((e) => [e.item_id, e]));
  const nextIds = new Set(next.map((n) => n.item_id));
  const inserts = [];
  for (const s of next) {
    const e = byItem.get(s.item_id);
    if (!e) {
      inserts.push({ trip_id: tripId, item_id: s.item_id, quantity: s.quantity, source: "suggested", suggestion_status: "pending", reason: s.reason });
    } else if (e.source === "suggested" && e.suggestion_status === "pending") {
      await supabase.from("trip_items").update({ reason: s.reason, quantity: s.quantity }).eq("id", e.id);
    } else if (e.source === "suggested" && e.suggestion_status === "confirmed") {
      await supabase.from("trip_items").update({ reason: s.reason }).eq("id", e.id);
    }
  }
  if (inserts.length) must(await supabase.from("trip_items").insert(inserts));
  const stale = existing.filter(
    (e) => e.source === "suggested" && e.suggestion_status === "pending" && !nextIds.has(e.item_id),
  );
  if (stale.length) await supabase.from("trip_items").delete().in("id", stale.map((s) => s.id));
}

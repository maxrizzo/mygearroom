import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, CloudSun, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItems, useTemplates, useTrip, type TripBundle } from "@/lib/data";
import { cap, formatWeight, type TripItem } from "@/lib/gear";
import { updateRow, writeCache } from "@/lib/offline";
import type { Stop, TripWeather } from "@/lib/weather";
import { Button } from "@/components/ui/button";
import { ItemThumb, PageHeader } from "@/components/gear-ui";
import { ItemPicker } from "@/components/ItemPicker";
import { WeatherView } from "@/components/WeatherView";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/pack/$id")({
  head: () => ({ meta: [
    { title: "Packing list — Gear Room" },
    { name: "description", content: "Manage the gear packed for your trip." },
    { property: "og:title", content: "Packing list — Gear Room" },
    { property: "og:description", content: "Manage the gear packed for your trip." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PackList,
});

function PackList() {
  const { id } = Route.useParams();
  const { data } = useTrip(id);
  const { data: items = [] } = useItems();
  const { data: templates = [] } = useTemplates();
  const qc = useQueryClient();
  const [showPacked, setShowPacked] = useState(true);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const { trip, tripItems } = data;
  const reload = () => qc.invalidateQueries({ queryKey: ["trip", id] });

  const patchLocal = (rowId: string, patch: Partial<TripItem>) => {
    const next: TripBundle = { trip, tripItems: tripItems.map((t) => (t.id === rowId ? { ...t, ...patch } : t)) };
    qc.setQueryData(["trip", id], next);
    writeCache(`trip:${id}`, next);
  };
  const patch = async (rowId: string, p: Partial<TripItem>) => {
    patchLocal(rowId, p);
    await updateRow("trip_items", rowId, p);
  };
  const remove = async (row: TripItem) => {
    if (row.source === "suggested") return patch(row.id, { suggestion_status: "dismissed" });
    await supabase.from("trip_items").delete().eq("id", row.id);
    reload();
  };

  const visible = tripItems.filter((t) => t.suggestion_status !== "dismissed" && byId.has(t.item_id));
  const pending = visible.filter((t) => t.source === "suggested" && t.suggestion_status === "pending");
  const list = visible.filter((t) => !(t.source === "suggested" && t.suggestion_status === "pending"));
  const packed = list.filter((t) => t.packed);

  const groups = new Map<string, TripItem[]>();
  for (const t of list) {
    if (!showPacked && t.packed) continue;
    const loc = byId.get(t.item_id)?.storage_location?.trim() || "No location";
    groups.set(loc, [...(groups.get(loc) ?? []), t]);
  }
  const sortedGroups = [...groups.entries()].sort(([a], [b]) => (a === "No location" ? 1 : b === "No location" ? -1 : a.localeCompare(b)));

  const weightOf = (t: TripItem) => (byId.get(t.item_id)?.weight_g ?? 0) * t.quantity;
  const total = packed.reduce((s, t) => s + weightOf(t), 0);
  const byCat = new Map<string, number>();
  for (const t of packed) {
    const c = byId.get(t.item_id)!.category;
    byCat.set(c, (byCat.get(c) ?? 0) + weightOf(t));
  }

  const template = templates.find((t) => t.id === trip.template_id);
  const optional = (template?.items ?? []).filter((ti) => ti.mode === "optional" && !tripItems.some((t) => t.item_id === ti.item_id && t.suggestion_status !== "dismissed"));

  async function addItems(ids: string[], source = "manual") {
    for (const item_id of ids) {
      const existing = tripItems.find((t) => t.item_id === item_id);
      if (existing) await supabase.from("trip_items").update({ source, suggestion_status: null, reason: null }).eq("id", existing.id);
      else await supabase.from("trip_items").insert({ trip_id: id, item_id, quantity: byId.get(item_id)?.quantity ?? 1, source });
    }
    reload();
  }

  return (
    <div>
      <Link to="/trips/$id" params={{ id }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Trip</Link>
      <PageHeader eyebrow={`${packed.length} of ${list.length} packed`} title={trip.name} />

      <div className="sticky top-0 z-30 -mx-4 mb-6 border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="flex items-baseline justify-between">
          <p className="num text-2xl font-semibold">{formatWeight(total)}</p>
          <button className="text-sm text-muted-foreground" onClick={() => setShowPacked(!showPacked)}>{showPacked ? "Hide packed" : "Show packed"}</button>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${list.length ? (packed.length / list.length) * 100 : 0}%` }} />
        </div>
        {byCat.size > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {[...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, w]) => <span key={c}>{cap(c)} <span className="num">{formatWeight(w)}</span></span>)}
          </div>
        )}
      </div>

      <Collapsible className="mb-6">
        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><CloudSun className="h-4 w-4" /> Weather</CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <WeatherView stops={(trip.itinerary as unknown as Stop[]) ?? []} weather={trip.weather as unknown as TripWeather | null} start={trip.start_date} />
        </CollapsibleContent>
      </Collapsible>

      {pending.length > 0 && (
        <section className="mb-8 rounded-2xl border border-primary/40 bg-primary/5 p-4">
          <p className="mb-3 flex items-center gap-2 font-display font-bold text-primary-ink"><Sparkles className="h-4 w-4" /> Suggested clothing</p>
          <div className="space-y-2">
            {pending.map((t) => {
              const it = byId.get(t.item_id)!;
              return (
                <div key={t.id} className="flex items-center gap-3 rounded-xl bg-card p-2">
                  <ItemThumb url={it.photo_url} name={it.name} className="h-12 w-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.name}{t.quantity > 1 && <span className="num text-muted-foreground"> ×{t.quantity}</span>}</p>
                    <p className="text-xs text-muted-foreground">{t.reason}</p>
                  </div>
                  <Button size="icon" variant="ghost" aria-label="Remove suggestion" className="h-11 w-11" onClick={() => patch(t.id, { suggestion_status: "dismissed" })}><X className="h-5 w-5" /></Button>
                  <Button size="icon" aria-label="Confirm suggestion" className="h-11 w-11" onClick={() => patch(t.id, { suggestion_status: "confirmed" })}><Check className="h-5 w-5" /></Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {sortedGroups.map(([loc, rows]) => (
        <section key={loc} className="mb-6">
          <p className="eyebrow mb-2">{loc}</p>
          <div className="divide-y overflow-hidden rounded-2xl border bg-card">
            {rows.map((t) => {
              const it = byId.get(t.item_id)!;
              return (
                <div key={t.id} className="flex items-center">
                  <button onClick={() => patch(t.id, { packed: !t.packed })} className="flex min-h-16 flex-1 items-center gap-3 p-3 text-left">
                    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition-colors", t.packed ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                      {t.packed && <Check className="h-5 w-5" strokeWidth={3} />}
                    </span>
                    <div className={cn("min-w-0 flex-1", t.packed && "opacity-50")}>
                      <p className={cn("truncate font-medium", t.packed && "line-through")}>{it.name}{t.quantity > 1 && <span className="num text-muted-foreground"> ×{t.quantity}</span>}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.source === "suggested" ? `Suggested · ${t.reason}` : cap(it.category)}{it.weight_g ? ` · ${formatWeight(weightOf(t))}` : ""}
                      </p>
                    </div>
                  </button>
                  <Button size="icon" variant="ghost" aria-label="Remove" className="mr-1 text-muted-foreground" onClick={() => remove(t)}><X className="h-4 w-4" /></Button>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <div className="mt-8 flex flex-wrap gap-2">
        <ItemPicker label="Add gear" exclude={new Set(visible.map((t) => t.item_id))} onPick={(ids) => addItems(ids)} />
      </div>

      {optional.length > 0 && (
        <section className="mt-8">
          <p className="eyebrow mb-2">Optional from template</p>
          <div className="flex flex-wrap gap-2">
            {optional.map((o) => {
              const it = byId.get(o.item_id);
              return it ? (
                <button key={o.id} onClick={() => addItems([o.item_id], "template").then(() => toast.success(`Added ${it.name}`))} className="rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-primary">
                  + {it.name}
                </button>
              ) : null;
            })}
          </div>
        </section>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItems, useTemplates, useTrip } from "@/lib/data";
import type { TripItem } from "@/lib/gear";
import type { Stop, TripWeather } from "@/lib/weather";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ItemThumb, PageHeader } from "@/components/gear-ui";
import { ItemPicker } from "@/components/ItemPicker";
import { WeatherView } from "@/components/WeatherView";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/logbook/$id")({
  head: () => ({ meta: [
    { title: "Trip report — Gear Room" },
    { name: "description", content: "Record gear use and notes from your trip." },
    { property: "og:title", content: "Trip report — Gear Room" },
    { property: "og:description", content: "Record gear use and notes from your trip." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Report,
});

const USAGE = [
  { v: "used", label: "Used" },
  { v: "not_used", label: "Not used" },
  { v: "forgot", label: "Forgot it" },
] as const;

function Report() {
  const { id } = Route.useParams();
  const { data } = useTrip(id);
  const { data: items = [] } = useItems();
  const { data: templates = [] } = useTemplates();
  const qc = useQueryClient();
  const [offer, setOffer] = useState<{ remove: Set<string>; add: Set<string> } | null>(null);
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const { trip, tripItems } = data;
  const byId = new Map(items.map((i) => [i.id, i]));
  const rows = tripItems.filter((t) => t.suggestion_status !== "dismissed" && !(t.source === "suggested" && t.suggestion_status === "pending") && byId.has(t.item_id));
  const reload = () => qc.invalidateQueries({ queryKey: ["trip", id] });
  const template = templates.find((t) => t.id === trip.template_id);

  const setUsage = async (t: TripItem, usage: string) => {
    await supabase.from("trip_items").update({ usage }).eq("id", t.id);
    reload();
  };

  async function finish() {
    await supabase.from("trips").update({ report_done: true }).eq("id", id);
    await qc.invalidateQueries({ queryKey: ["trips"] });
    reload();
    if (!template) return void toast.success("Report saved");
    const inTpl = new Set(template.items.map((i) => i.item_id));
    const remove = new Set(rows.filter((r) => r.usage === "not_used" && inTpl.has(r.item_id)).map((r) => r.item_id));
    const add = new Set(rows.filter((r) => r.usage === "forgot" && !inTpl.has(r.item_id)).map((r) => r.item_id));
    if (remove.size || add.size) setOffer({ remove, add });
    else toast.success("Report saved");
  }

  async function applyOffer() {
    if (!offer || !template) return;
    if (offer.remove.size) await supabase.from("template_items").delete().eq("template_id", template.id).in("item_id", [...offer.remove]);
    if (offer.add.size) await supabase.from("template_items").insert([...offer.add].map((item_id) => ({ template_id: template.id, item_id, mode: "always" })));
    await qc.invalidateQueries({ queryKey: ["templates"] });
    setOffer(null);
    toast.success(`${template.name} updated`);
  }

  return (
    <div>
      <Link to="/logbook" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Logbook</Link>
      <PageHeader eyebrow={`${trip.start_date} → ${trip.end_date}`} title={trip.name} />

      <section className="mb-10">
        <h2 className="mb-3 text-xl font-bold">Weather & itinerary</h2>
        <WeatherView stops={(trip.itinerary as unknown as Stop[]) ?? []} weather={trip.weather as unknown as TripWeather | null} start={trip.start_date} />
        {trip.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">{trip.notes}</p>}
      </section>

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Gear report</h2>
          <ItemPicker
            label="I forgot…"
            exclude={new Set(rows.map((r) => r.item_id))}
            onPick={async (ids) => {
              await supabase.from("trip_items").upsert(ids.map((item_id) => ({ trip_id: id, item_id, source: "manual", usage: "forgot", suggestion_status: null })), { onConflict: "trip_id,item_id" });
              reload();
            }}
          />
        </div>
        <div className="divide-y rounded-2xl border bg-card">
          {rows.map((t) => {
            const it = byId.get(t.item_id)!;
            return (
              <div key={t.id} className="flex flex-wrap items-center gap-3 p-3">
                <ItemThumb url={it.photo_url} name={it.name} className="h-12 w-12 shrink-0 rounded-lg" />
                <p className="min-w-0 flex-1 truncate font-medium">{it.name}</p>
                <div className="flex w-full rounded-full bg-muted p-1 text-sm font-semibold sm:w-auto">
                  {USAGE.map((u) => (
                    <button key={u.v} onClick={() => setUsage(t, u.v)} className={cn("flex-1 rounded-full px-3 py-2 sm:flex-none", t.usage === u.v ? (u.v === "forgot" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground") : "text-muted-foreground")}>
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold">Trip & conditions</h2>
        <Textarea rows={5} placeholder="How did it go? Snow, rock, water sources…" defaultValue={trip.report_notes ?? ""} onBlur={(e) => supabase.from("trips").update({ report_notes: e.target.value }).eq("id", id)} />
      </section>
      <Button size="lg" className="h-12 w-full sm:w-auto sm:px-10" onClick={finish}>{trip.report_done ? "Save report again" : "Finish report"}</Button>

      <Dialog open={!!offer} onOpenChange={(o) => !o && setOffer(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Update “{template?.name}”?</DialogTitle></DialogHeader>
          {offer && (
            <div className="space-y-4">
              {[...offer.remove].length > 0 && <OfferList title="Remove — not used" ids={offer.remove} names={byId} onToggle={(s) => setOffer({ ...offer, remove: s })} />}
              {[...offer.add].length > 0 && <OfferList title="Add — forgot it" ids={offer.add} names={byId} onToggle={(s) => setOffer({ ...offer, add: s })} />}
              <div className="flex gap-2">
                <Button variant="secondary" className="h-11 flex-1" onClick={() => setOffer(null)}>Keep as is</Button>
                <Button className="h-11 flex-1" onClick={applyOffer}>Update template</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OfferList({ title, ids, names, onToggle }: { title: string; ids: Set<string>; names: Map<string, { name: string }>; onToggle: (s: Set<string>) => void }) {
  const [all] = useState(() => [...ids]);
  return (
    <div>
      <p className="eyebrow mb-2">{title}</p>
      {all.map((i) => (
        <label key={i} className="flex items-center gap-3 py-1.5">
          <Checkbox checked={ids.has(i)} onCheckedChange={(c) => { const n = new Set(ids); if (c) n.add(i); else n.delete(i); onToggle(n); }} />
          {names.get(i)?.name}
        </label>
      ))}
    </div>
  );
}

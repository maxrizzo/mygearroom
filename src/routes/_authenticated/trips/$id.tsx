import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Backpack, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItems, useTrip } from "@/lib/data";
import { tripDays } from "@/lib/gear";
import { refreshWeather } from "@/lib/trip-actions";
import type { Stop, TripWeather } from "@/lib/weather";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/gear-ui";
import { WeatherView } from "@/components/WeatherView";
import { ItineraryEditor } from "@/components/Itinerary";

export const Route = createFileRoute("/_authenticated/trips/$id")({
  head: () => ({ meta: [{ title: "Trip — Gear Room" }] }),
  component: TripPage,
});

function TripPage() {
  const { id } = Route.useParams();
  const { data } = useTrip(id);
  const { data: items = [] } = useItems();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const { trip, tripItems } = data;
  const itinerary = (trip.itinerary as unknown as Stop[]) ?? [];
  const weather = trip.weather as unknown as TripWeather | null;
  const reload = () => Promise.all([qc.invalidateQueries({ queryKey: ["trip", id] }), qc.invalidateQueries({ queryKey: ["trips"] })]);

  async function refresh() {
    setBusy(true);
    try {
      await refreshWeather(trip, tripItems, items);
      await reload();
      toast.success("Forecast updated");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function setStatus(status: string) {
    await supabase.from("trips").update({ status }).eq("id", id);
    await reload();
  }

  return (
    <div>
      <Link to="/pack" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Packing</Link>
      <PageHeader
        eyebrow={`${format(new Date(trip.start_date), "d MMM")} – ${format(new Date(trip.end_date), "d MMM yyyy")} · ${tripDays(trip.start_date, trip.end_date)} days · ${trip.status}`}
        title={trip.name}
        action={<Button variant="ghost" size="icon" aria-label="Delete trip" onClick={async () => {
          if (!confirm("Delete this trip?")) return;
          await supabase.from("trips").delete().eq("id", id);
          await qc.invalidateQueries({ queryKey: ["trips"] });
          navigate({ to: "/pack" });
        }}><Trash2 className="h-5 w-5" /></Button>}
      />

      <div className="mb-8 flex flex-wrap gap-2">
        <Button asChild className="h-11"><Link to="/pack/$id" params={{ id }}><Backpack className="h-4 w-4" /> Packing list</Link></Button>
        {trip.status === "upcoming" && <Button variant="secondary" className="h-11" onClick={() => setStatus("active")}>Make active trip</Button>}
        {trip.status !== "completed" && <Button variant="secondary" className="h-11" onClick={async () => { await setStatus("completed"); navigate({ to: "/logbook/$id", params: { id } }); }}>Complete & write report</Button>}
      </div>

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Weather</h2>
          <Button variant="secondary" size="sm" disabled={busy || !itinerary.length} onClick={refresh}>
            <RefreshCw className={"h-4 w-4 " + (busy ? "animate-spin" : "")} /> Refresh
          </Button>
        </div>
        {weather && <p className="mb-3 text-xs text-muted-foreground">Updated {format(new Date(weather.fetchedAt), "d MMM, HH:mm")}</p>}
        <WeatherView stops={itinerary} weather={weather} start={trip.start_date} />
      </section>

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Itinerary</h2>
          {editing ? (
            <Button size="sm" onClick={async () => { await supabase.from("trips").update({ itinerary: stops as never }).eq("id", id); setEditing(false); await reload(); }}>Save</Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => { setStops(itinerary); setEditing(true); }}><Pencil className="h-4 w-4" /> Edit</Button>
          )}
        </div>
        {editing ? <ItineraryEditor stops={stops} onChange={setStops} defaultDate={trip.start_date} /> : !itinerary.length && <p className="text-sm text-muted-foreground">No stops yet.</p>}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Notes</h2>
        <Textarea rows={4} defaultValue={trip.notes ?? ""} onBlur={(e) => supabase.from("trips").update({ notes: e.target.value }).eq("id", id).then(reload)} />
      </section>
    </div>
  );
}

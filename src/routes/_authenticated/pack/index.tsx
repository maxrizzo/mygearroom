import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { format } from "date-fns";
import { useTrips } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/pack/")({
  head: () => ({ meta: [{ title: "Packing — Gear Room" }] }),
  component: PackIndex,
});

function PackIndex() {
  const { data: trips = [] } = useTrips();
  const live = trips.filter((t) => t.status !== "completed").sort((a, b) => a.start_date.localeCompare(b.start_date));
  const active = live.filter((t) => t.status === "active");
  const upcoming = live.filter((t) => t.status === "upcoming");
  return (
    <div>
      <PageHeader
        eyebrow="Get ready"
        title="Packing"
        action={<Button asChild className="h-11 rounded-full"><Link to="/trips/new"><Plus className="h-4 w-4" /> New trip</Link></Button>}
      />
      {!live.length && <Empty title="No upcoming trips">Plan a trip from a template to get a packing list with weather-aware clothing.</Empty>}
      {active.length > 0 && <Group title="Active" trips={active} highlight />}
      {upcoming.length > 0 && <Group title="Upcoming" trips={upcoming} />}
    </div>
  );
}

function Group({ title, trips, highlight }: { title: string; trips: ReturnType<typeof useTrips>["data"] & object; highlight?: boolean }) {
  return (
    <section className="mb-8">
      <p className="eyebrow mb-3">{title}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {trips.map((t) => (
          <div key={t.id} className={"rounded-2xl p-5 shadow-card " + (highlight ? "bg-primary text-primary-foreground" : "bg-card")}>
            <p className="text-sm opacity-80">{format(new Date(t.start_date), "EEE d MMM")} – {format(new Date(t.end_date), "d MMM")}</p>
            <p className="mt-1 font-display text-2xl font-bold">{t.name}</p>
            <div className="mt-4 flex gap-2">
              <Button asChild variant={highlight ? "secondary" : "default"} className="h-11 flex-1"><Link to="/pack/$id" params={{ id: t.id }}>Packing list</Link></Button>
              <Button asChild variant={highlight ? "secondary" : "outline"} className="h-11"><Link to="/trips/$id" params={{ id: t.id }}>Trip <ChevronRight className="h-4 w-4" /></Link></Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

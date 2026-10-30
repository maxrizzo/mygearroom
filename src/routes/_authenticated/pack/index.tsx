import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarSearch, ChevronDown, ChevronRight, ListChecks, Plus } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTrips } from "@/lib/data";
import { importCalendarTrips } from "@/lib/calendar.functions";
import { cap } from "@/lib/gear";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/gear-ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/pack/")({
  head: () => ({ meta: [
    { title: "Packing — Gear Room" },
    { name: "description", content: "Review and prepare your outdoor trips." },
    { property: "og:title", content: "Packing — Gear Room" },
    { property: "og:description", content: "Review and prepare your outdoor trips." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PackIndex,
});

function PackIndex() {
  const { data: trips = [] } = useTrips();
  const qc = useQueryClient();
  const importFn = useServerFn(importCalendarTrips);
  const [importing, setImporting] = useState(false);
  const live = trips.filter((t) => t.status !== "completed").sort((a, b) => a.start_date.localeCompare(b.start_date));
  const review = live.filter((t) => t.needs_review);
  const active = live.filter((t) => t.status === "active" && !t.needs_review);
  const upcoming = live.filter((t) => t.status === "upcoming" && !t.needs_review);

  async function runImport() {
    setImporting(true);
    try {
      const r = await importFn();
      if (r.error) return void toast.error(r.error);
      await qc.invalidateQueries({ queryKey: ["trips"] });
      toast.success(r.created ? `Found ${r.created} new trip${r.created > 1 ? "s" : ""} — review them below` : "No new trips in your calendar");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:flex sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow mb-1">Get ready</p>
          <h1 className="truncate text-3xl font-extrabold sm:text-4xl">Packing</h1>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-11 shrink-0 rounded-full" disabled={importing}>
              <Plus className="h-4 w-4 shrink-0" /> {importing ? "Scanning…" : "New trip"} <ChevronDown className="h-4 w-4 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link to="/trips/new" className="min-h-11"><Plus className="mr-2 h-4 w-4 shrink-0" /> Create trip</Link></DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => void runImport()}><CalendarSearch className="mr-2 h-4 w-4 shrink-0" /> From calendar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mb-6 border-b pb-4">
        <Button asChild variant="outline" className="h-11 rounded-full"><Link to="/templates"><ListChecks className="h-4 w-4 shrink-0" /> Trip templates</Link></Button>
      </div>
      {!live.length && <Empty title="No upcoming trips">No trips planned yet.</Empty>}
      {review.length > 0 && <Group title="To review" trips={review} />}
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
          <div key={t.id} className={"rounded-2xl p-5 shadow-card " + (highlight ? "bg-primary text-primary-foreground" : "bg-card") + (t.needs_review ? " border-2 border-dashed border-primary" : "")}>
            <p className="text-sm opacity-80">{format(new Date(t.start_date), "EEE d MMM")} – {format(new Date(t.end_date), "d MMM")}{t.sport && ` · ${cap(t.sport)}`}</p>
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

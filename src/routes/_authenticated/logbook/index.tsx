import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { format } from "date-fns";
import { useTrips } from "@/lib/data";
import type { Stop } from "@/lib/weather";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/logbook/")({
  head: () => ({ meta: [{ title: "Logbook — Gear Room" }] }),
  component: Logbook,
});

function Logbook() {
  const { data: trips = [] } = useTrips();
  const done = trips.filter((t) => t.status === "completed");
  return (
    <div>
      <PageHeader
        eyebrow={`${done.length} trips`}
        title="Logbook"
        action={<Button asChild variant="ghost" size="icon" aria-label="Settings"><Link to="/settings"><Settings className="h-5 w-5" /></Link></Button>}
      />
      {!done.length && <Empty title="No trips logged yet">Completed trips land here with their itinerary, weather and report.</Empty>}
      <ol className="relative space-y-4 border-l-2 border-border pl-6">
        {done.map((t) => {
          const stops = (t.itinerary as unknown as Stop[]) ?? [];
          return (
            <li key={t.id} className="relative">
              <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4 border-background bg-primary" />
              <Link to="/logbook/$id" params={{ id: t.id }} className="block rounded-2xl bg-card p-5 shadow-card">
                <p className="eyebrow">{format(new Date(t.start_date), "d MMM yyyy")}</p>
                <p className="mt-1 font-display text-xl font-bold">{t.name}</p>
                {stops.length > 0 && <p className="mt-1 truncate text-sm text-muted-foreground">{stops.map((s) => s.name.split(",")[0]).join(" → ")}</p>}
                {!t.report_done && <p className="mt-3 text-sm font-medium text-primary-ink">Write trip report →</p>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

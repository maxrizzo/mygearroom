import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { useTrips } from "@/lib/data";
import type { Stop } from "@/lib/weather";
import { Empty, PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/logbook/")({
  head: () => ({ meta: [
    { title: "Logbook — Gear Room" },
    { name: "description", content: "Review your past outdoor adventures." },
    { property: "og:title", content: "Logbook — Gear Room" },
    { property: "og:description", content: "Review your past outdoor adventures." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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

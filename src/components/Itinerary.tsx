import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";
import { fetchElevation, searchPlaces, type Place, type Stop } from "@/lib/weather";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ItineraryEditor({ stops, onChange, defaultDate }: { stops: Stop[]; onChange: (s: Stop[]) => void; defaultDate: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);

  useEffect(() => {
    const t = setTimeout(() => searchPlaces(q).then(setResults).catch(() => setResults([])), 300);
    return () => clearTimeout(t);
  }, [q]);

  async function add(p: Place) {
    setQ("");
    setResults([]);
    const last = stops.at(-1)?.date ?? defaultDate;
    const elevation = p.elevation != null ? Math.round(p.elevation) : await fetchElevation(p.latitude, p.longitude);
    onChange([
      ...stops,
      { id: crypto.randomUUID(), date: last, name: [p.name, p.admin1, p.country].filter(Boolean).join(", "), lat: p.latitude, lon: p.longitude, elevation },
    ]);
  }
  const patch = (id: string, v: Partial<Stop>) => onChange(stops.map((s) => (s.id === id ? { ...s, ...v } : s)));

  return (
    <div className="space-y-3">
      {stops.map((s, i) => (
        <div key={s.id} className="rounded-2xl border bg-card p-3">
          <div className="flex items-start gap-2">
            <span className="num mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{i + 1}</span>
            <p className="flex-1 font-medium">{s.name}</p>
            <Button type="button" size="icon" variant="ghost" aria-label="Remove stop" onClick={() => onChange(stops.filter((x) => x.id !== s.id))}><X className="h-4 w-4" /></Button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[160px_130px_1fr]">
            <Input type="date" value={s.date} onChange={(e) => patch(s.id, { date: e.target.value })} className="h-10" />
            <div className="relative">
              <Input type="number" value={s.elevation ?? ""} onChange={(e) => patch(s.id, { elevation: e.target.value === "" ? null : Number(e.target.value) })} className="num h-10 pr-8" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">m</span>
            </div>
            <Input placeholder="Note (hut night, summit day…)" value={s.note ?? ""} onChange={(e) => patch(s.id, { note: e.target.value })} className="col-span-2 h-10 sm:col-span-1" />
          </div>
        </div>
      ))}
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Add a stop — search a place" value={q} onChange={(e) => setQ(e.target.value)} className="h-11 pl-10" />
        {results.length > 0 && (
          <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border bg-popover shadow-card">
            {results.map((p) => (
              <button key={p.id} type="button" onClick={() => add(p)} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-accent">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground"> · {[p.admin1, p.country].filter(Boolean).join(", ")}{p.elevation != null ? ` · ${Math.round(p.elevation)} m` : ""}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

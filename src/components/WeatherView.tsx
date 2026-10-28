import { CloudRain, Snowflake, ThermometerSnowflake, ThermometerSun, Wind } from "lucide-react";
import { format } from "date-fns";
import { summarize, type Stop, type TripWeather } from "@/lib/weather";

export function WeatherView({ stops, weather, start }: { stops: Stop[]; weather: TripWeather | null; start: string }) {
  if (!stops.length) return <p className="text-sm text-muted-foreground">Add itinerary stops to see the forecast.</p>;
  if (!weather) return <p className="text-sm text-muted-foreground">No forecast fetched yet.</p>;
  const s = summarize(weather, start);
  const byId = new Map(weather.stops.map((w) => [w.stopId, w]));
  return (
    <div className="space-y-4">
      {s.anyAvailable && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Sum icon={ThermometerSnowflake} label="Coldest" value={s.coldest && `${Math.round(s.coldest.value)}°`} day={s.coldest?.day} />
          <Sum icon={ThermometerSun} label="Warmest" value={s.warmest && `${Math.round(s.warmest.value)}°`} day={s.warmest?.day} />
          <Sum icon={CloudRain} label="Wettest" value={s.wettest && `${s.wettest.value.toFixed(1)} mm`} day={s.wettest?.day} />
          <Sum icon={Wind} label="Windiest" value={s.windiest && `${Math.round(s.windiest.value)} km/h`} day={s.windiest?.day} />
        </div>
      )}
      <div className="divide-y rounded-2xl border bg-card">
        {stops.map((st) => {
          const w = byId.get(st.id);
          return (
            <div key={st.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
              <div className="min-w-0 flex-1">
                <p className="eyebrow">{format(new Date(st.date + "T12:00:00"), "EEE d MMM")}{st.elevation != null ? ` · ${st.elevation} m` : ""}</p>
                <p className="truncate font-medium">{st.name}</p>
                {st.note && <p className="text-xs text-muted-foreground">{st.note}</p>}
              </div>
              {w?.available ? (
                <div className="num flex gap-4 text-sm">
                  <span><span className="text-muted-foreground">{Math.round(w.tmin!)}°</span> / {Math.round(w.tmax!)}°</span>
                  <span className="flex items-center gap-1"><CloudRain className="h-4 w-4 text-muted-foreground" />{w.precip!.toFixed(1)}</span>
                  {w.snow! > 0 && <span className="flex items-center gap-1"><Snowflake className="h-4 w-4 text-muted-foreground" />{w.snow!.toFixed(1)}</span>}
                  <span className="flex items-center gap-1"><Wind className="h-4 w-4 text-muted-foreground" />{Math.round(w.wind!)}</span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Forecast not available yet — refresh closer to the date</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Sum({ icon: Icon, label, value, day }: { icon: typeof Wind; label: string; value?: string | undefined; day?: number | undefined }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="eyebrow flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" />{label}</p>
      <p className="num mt-1 text-xl font-semibold">{value ?? "—"}</p>
      {day && <p className="text-xs text-muted-foreground">Day {day}</p>}
    </div>
  );
}

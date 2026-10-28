export type Stop = {
  id: string;
  date: string; // yyyy-mm-dd
  name: string;
  lat: number;
  lon: number;
  elevation: number | null;
  note?: string;
};

export type StopWeather = {
  stopId: string;
  date: string;
  available: boolean;
  tmin?: number;
  tmax?: number;
  precip?: number; // mm
  snow?: number; // cm
  wind?: number; // km/h max
};

export type TripWeather = { fetchedAt: string; stops: StopWeather[] };

export type Place = {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  elevation?: number;
};

export async function searchPlaces(q: string): Promise<Place[]> {
  if (q.trim().length < 2) return [];
  const r = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`,
  );
  const j = await r.json();
  return j.results ?? [];
}

export async function fetchElevation(lat: number, lon: number): Promise<number | null> {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
    const j = await r.json();
    return Math.round(j.elevation?.[0]) ?? null;
  } catch {
    return null;
  }
}

const FORECAST_DAYS = 16;

export function isWithinForecast(date: string, now = new Date()) {
  const d = new Date(date + "T00:00:00Z").getTime();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diff = (d - today) / 86400000;
  return diff >= 0 && diff < FORECAST_DAYS;
}

export async function fetchStopWeather(stop: Stop): Promise<StopWeather> {
  if (!isWithinForecast(stop.date)) return { stopId: stop.id, date: stop.date, available: false };
  const params = new URLSearchParams({
    latitude: String(stop.lat),
    longitude: String(stop.lon),
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max",
    timezone: "auto",
    start_date: stop.date,
    end_date: stop.date,
  });
  if (stop.elevation != null) params.set("elevation", String(stop.elevation));
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!r.ok) return { stopId: stop.id, date: stop.date, available: false };
  const j = await r.json();
  const d = j.daily;
  if (!d || d.temperature_2m_max?.[0] == null) return { stopId: stop.id, date: stop.date, available: false };
  return {
    stopId: stop.id,
    date: stop.date,
    available: true,
    tmax: d.temperature_2m_max[0],
    tmin: d.temperature_2m_min[0],
    precip: d.precipitation_sum[0] ?? 0,
    snow: d.snowfall_sum[0] ?? 0,
    wind: d.wind_speed_10m_max[0] ?? 0,
  };
}

export async function fetchTripWeather(stops: Stop[]): Promise<TripWeather> {
  const results = await Promise.all(stops.map(fetchStopWeather));
  return { fetchedAt: new Date().toISOString(), stops: results };
}

export type WeatherSummary = {
  coldest?: undefined | { value: number; date: string; day: number };
  warmest?: undefined | { value: number; date: string; day: number };
  wettest?: undefined | { value: number; date: string; day: number; snow: number };
  windiest?: undefined | { value: number; date: string; day: number };
  anyAvailable: boolean;
  allAvailable: boolean;
};

export function summarize(weather: TripWeather | null | undefined, tripStart: string): WeatherSummary {
  const stops = weather?.stops ?? [];
  const avail = stops.filter((s) => s.available);
  const dayOf = (date: string) =>
    Math.round((new Date(date).getTime() - new Date(tripStart).getTime()) / 86400000) + 1;
  const pick = (key: "tmin" | "tmax" | "precip" | "wind", fn: (a: number, b: number) => boolean) => {
    let best: StopWeather | undefined;
    for (const s of avail) if (s[key] != null && (!best || fn(s[key]!, best[key]!))) best = s;
    return best;
  };
  const c = pick("tmin", (a, b) => a < b);
  const w = pick("tmax", (a, b) => a > b);
  const p = pick("precip", (a, b) => a > b);
  const wi = pick("wind", (a, b) => a > b);
  return {
    coldest: c && { value: c.tmin!, date: c.date, day: dayOf(c.date) },
    warmest: w && { value: w.tmax!, date: w.date, day: dayOf(w.date) },
    wettest: p && { value: p.precip!, date: p.date, day: dayOf(p.date), snow: p.snow ?? 0 },
    windiest: wi && { value: wi.wind!, date: wi.date, day: dayOf(wi.date) },
    anyAvailable: avail.length > 0,
    allAvailable: stops.length > 0 && avail.length === stops.length,
  };
}

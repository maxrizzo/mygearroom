import { supabase } from "@/integrations/supabase/client";
import { syncSuggestions } from "./data";
import { tripDays, type Item, type Trip, type TripItem } from "./gear";
import { suggestClothing } from "./suggest";
import { fetchTripWeather, summarize, type Stop } from "./weather";

export async function refreshWeather(trip: Trip, tripItems: TripItem[], items: Item[]) {
  const stops = (trip.itinerary as unknown as Stop[]) ?? [];
  const weather = await fetchTripWeather(stops);
  await supabase.from("trips").update({ weather: weather as never, weather_fetched_at: weather.fetchedAt }).eq("id", trip.id);
  const suggestions = suggestClothing(items, summarize(weather, trip.start_date), tripDays(trip.start_date, trip.end_date));
  if (suggestions.length || tripItems.some((t) => t.source === "suggested")) {
    await syncSuggestions(trip.id, tripItems, suggestions);
  }
  return weather;
}

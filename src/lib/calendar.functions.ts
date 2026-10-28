import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiJson } from "./ai.server";
import { SPORTS } from "./gear";
import { eventDates, type CalEvent } from "./calendar-dates";

const GATEWAY = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

type Pick = { event_id: string; is_trip: boolean; name: string; sport: (typeof SPORTS)[number] | null; template_id: string | null; place: string | null };

async function geocode(q: string) {
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
    const p = (await r.json()).results?.[0];
    return p ? { name: [p.name, p.admin1].filter(Boolean).join(", "), lat: p.latitude as number, lon: p.longitude as number, elevation: p.elevation != null ? Math.round(p.elevation) : null } : null;
  } catch {
    return null;
  }
}

/** Scan the next 6 months of Google Calendar and create draft trips for outdoor events. */
export const importCalendarTrips = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ created: number; scanned: number; error: string | null }> => {
    const { supabase, userId } = context;
    const lk = process.env["LOVABLE_API_KEY"];
    const ck = process.env["GOOGLE_CALENDAR_API_KEY"];
    if (!lk || !ck) return { created: 0, scanned: 0, error: "Google Calendar isn't connected." };

    const now = new Date();
    const qs = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: new Date(now.getTime() + 183 * 86400000).toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
    });
    const r = await fetch(`${GATEWAY}/calendars/primary/events?${qs}`, { headers: { Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": ck } });
    if (!r.ok) {
      console.error("calendar", r.status, (await r.text()).slice(0, 500));
      return { created: 0, scanned: 0, error: `Couldn't read your calendar (${r.status}).` };
    }
    const events = ((await r.json()).items ?? []) as CalEvent[];

    const { data: existing } = await supabase.from("trips").select("calendar_event_id").not("calendar_event_id", "is", null);
    const seen = new Set((existing ?? []).map((t) => t.calendar_event_id));
    const fresh = events.filter((e) => e.status !== "cancelled" && e.summary && !seen.has(e.id));
    if (!fresh.length) return { created: 0, scanned: events.length, error: null };

    const { data: templates } = await supabase.from("trip_templates").select("id,name,sport");
    const tIds = (templates ?? []).map((t) => t.id);

    const { result, error } = await aiJson<{ trips: Pick[] }>({
      name: "trips",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["trips"],
        properties: {
          trips: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["event_id", "is_trip", "name", "sport", "template_id", "place"],
              properties: {
                event_id: { type: "string" },
                is_trip: { type: "boolean" },
                name: { type: "string" },
                sport: { anyOf: [{ type: "string", enum: [...SPORTS] }, { type: "null" }] },
                template_id: tIds.length ? { anyOf: [{ type: "string", enum: tIds }, { type: "null" }] } : { type: "null" },
                place: { anyOf: [{ type: "string" }, { type: "null" }] },
              },
            },
          },
        },
      },
      input: [
        {
          role: "system",
          content: `You sort a person's calendar events. Mark is_trip=true only for events where they will actually go out and do an outdoor activity (hike, climb, ski, camp, run, course field days, etc). Meetings, applications, deadlines, webinars, sign-up reminders and indoor classes are NOT trips.
For trips: give a short trip name, the best matching sport, the best matching template id from the list (null if none fits), and place = a geocodable place name (mountain, park, town) for the main destination, or null.
Templates: ${JSON.stringify(templates ?? [])}`,
        },
        {
          role: "user",
          content: JSON.stringify(
            fresh.map((e) => ({ event_id: e.id, title: e.summary, location: e.location ?? null, description: (e.description ?? "").replace(/<[^>]+>/g, " ").slice(0, 500), ...eventDates(e) })),
          ),
        },
      ],
    });
    if (error || !result) return { created: 0, scanned: events.length, error };

    let created = 0;
    for (const p of result.trips) {
      const ev = fresh.find((e) => e.id === p.event_id);
      if (!p.is_trip || !ev) continue;
      const { start, end } = eventDates(ev);
      const g = p.place ? await geocode(p.place) : null;
      const itinerary = g ? [{ id: crypto.randomUUID(), date: start, ...g }] : [];
      const template_id = p.template_id && tIds.includes(p.template_id) ? p.template_id : null;
      const notes = [ev.location && `Location: ${ev.location}`, ev.description?.replace(/<[^>]+>/g, " ").trim().slice(0, 1000)].filter(Boolean).join("\n\n") || null;
      const { data: trip, error: e1 } = await supabase
        .from("trips")
        .insert({ user_id: userId, name: p.name, start_date: start, end_date: end, template_id, sport: p.sport, itinerary, notes, needs_review: true, calendar_event_id: ev.id })
        .select("id")
        .single();
      if (e1 || !trip) {
        console.error("insert trip", e1);
        continue;
      }
      created++;
      if (template_id) {
        const { data: ti } = await supabase.from("template_items").select("item_id").eq("template_id", template_id).eq("mode", "always");
        if (ti?.length) {
          const { data: items } = await supabase.from("items").select("id,quantity").in("id", ti.map((t) => t.item_id));
          const q = new Map((items ?? []).map((i) => [i.id, i.quantity]));
          await supabase.from("trip_items").upsert(
            ti.map((t) => ({ trip_id: trip.id, item_id: t.item_id, quantity: q.get(t.item_id) ?? 1, source: "template" })),
            { onConflict: "trip_id,item_id", ignoreDuplicates: true },
          );
        }
      }
    }
    return { created, scanned: events.length, error: null };
  });

export type CalEvent = {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
};

function minusDay(d: string) {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - 1);
  return t.toISOString().slice(0, 10);
}

/** Trip start/end (inclusive yyyy-mm-dd) from a Google Calendar event. All-day end dates are exclusive. */
export function eventDates(e: Pick<CalEvent, "start" | "end">): { start: string; end: string } {
  const start = e.start.date ?? e.start.dateTime!.slice(0, 10);
  let end = e.end.date ? minusDay(e.end.date) : (e.end.dateTime ?? e.start.dateTime!).slice(0, 10);
  if (end < start) end = start;
  return { start, end };
}

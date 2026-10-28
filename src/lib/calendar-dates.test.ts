import { describe, expect, it } from "vitest";
import { eventDates } from "./calendar-dates";

describe("calendar event dates", () => {
  it("treats an all-day end date as exclusive", () => {
    expect(eventDates({ start: { date: "2026-10-21" }, end: { date: "2026-10-24" } })).toEqual({ start: "2026-10-21", end: "2026-10-23" });
  });
  it("makes a one-day all-day event a single-day trip", () => {
    expect(eventDates({ start: { date: "2026-12-12" }, end: { date: "2026-12-13" } })).toEqual({ start: "2026-12-12", end: "2026-12-12" });
  });
  it("uses the local date of timed events", () => {
    expect(eventDates({ start: { dateTime: "2026-10-29T21:00:00-07:00" }, end: { dateTime: "2026-10-30T09:00:00-07:00" } })).toEqual({ start: "2026-10-29", end: "2026-10-30" });
  });
});

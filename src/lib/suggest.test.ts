import { describe, expect, it } from "vitest";
import { suggestClothing } from "./suggest";

const base = { category: "clothing", status: "active", temp_min: null, temp_max: null, waterproof: false, windproof: false, per_day: false } as const;
const items = [
  { ...base, id: "socks", layer_type: "accessory", per_day: true },
  { ...base, id: "base", layer_type: "base" },
  { ...base, id: "puffy", layer_type: "insulation", temp_min: -15 },
  { ...base, id: "shell", layer_type: "shell", waterproof: true, windproof: true },
  { ...base, id: "retired", layer_type: "insulation", status: "retired" },
];
const summary = (over: object) => ({
  anyAvailable: true,
  allAvailable: true,
  coldest: { value: -8, date: "2026-01-02", day: 2 },
  warmest: { value: 2, date: "2026-01-01", day: 1 },
  wettest: { value: 0, date: "2026-01-01", day: 1, snow: 0 },
  windiest: { value: 5, date: "2026-01-01", day: 1 },
  ...over,
});

describe("suggestClothing", () => {
  it("gives per-day items one per trip day", () => {
    const s = suggestClothing(items as never, summary({}), 3);
    expect(s.find((x) => x.item_id === "socks")?.quantity).toBe(3);
  });
  it("suggests insulation with the low temperature as reason", () => {
    const s = suggestClothing(items as never, summary({}), 2);
    expect(s.find((x) => x.item_id === "puffy")?.reason).toContain("Low of -8°C on day 2");
  });
  it("adds a waterproof shell only when rain is expected", () => {
    expect(suggestClothing(items as never, summary({}), 2).some((x) => x.item_id === "shell")).toBe(false);
    const wet = suggestClothing(items as never, summary({ wettest: { value: 6, date: "2026-01-03", day: 3, snow: 0 } }), 2);
    expect(wet.find((x) => x.item_id === "shell")?.reason).toContain("Rain expected on day 3");
  });
  it("never suggests retired gear", () => {
    expect(suggestClothing(items as never, summary({}), 2).some((x) => x.item_id === "retired")).toBe(false);
  });
  it("suggests nothing without a forecast", () => {
    expect(suggestClothing(items as never, { anyAvailable: false, allAvailable: false }, 2)).toEqual([]);
  });
});

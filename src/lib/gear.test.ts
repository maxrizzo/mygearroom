import { describe, expect, it } from "vitest";

import { filterItems, type Item } from "./gear";

type Row = Pick<Item, "name" | "brand" | "model" | "storage_location" | "status" | "sports" | "category">;

const base: Row = {
  name: "Shell jacket",
  brand: "Nortec",
  model: null,
  storage_location: "hall closet",
  status: "active",
  sports: ["hiking"],
  category: "clothing",
};

const items: Row[] = [
  base,
  { ...base, name: "Two-person tent", brand: "Hilleberg", storage_location: "garage bin 3", status: "needs repair", sports: ["camping"], category: "shelter" },
  { ...base, name: "Old canister stove", brand: "MSR", storage_location: "kitchen drawer", status: "retired", sports: ["backpacking"], category: "cooking" },
];

const names = (rows: Row[]) => rows.map((r) => r.name);

describe("gear wall filtering", () => {
  it("hides retired gear by default but keeps gear awaiting repair", () => {
    expect(names(filterItems(items))).toEqual(["Shell jacket", "Two-person tent"]);
  });

  it("shows only the gear with the chosen status", () => {
    expect(names(filterItems(items, { status: "active" }))).toEqual(["Shell jacket"]);
    expect(names(filterItems(items, { status: "needs repair" }))).toEqual(["Two-person tent"]);
    expect(names(filterItems(items, { status: "retired" }))).toEqual(["Old canister stove"]);
  });

  it("shows retired gear only when asked for everything", () => {
    expect(names(filterItems(items, { status: "all" }))).toHaveLength(3);
  });

  it("filters by sport, category and search text", () => {
    expect(names(filterItems(items, { sport: "camping" }))).toEqual(["Two-person tent"]);
    expect(names(filterItems(items, { category: "cooking" }))).toEqual([]);
    expect(names(filterItems(items, { q: "garage bin 3" }))).toEqual(["Two-person tent"]);
    expect(names(filterItems(items, { q: "msr" }))).toEqual([]);
  });
});

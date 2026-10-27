import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useItems } from "@/lib/data";
import { CATEGORIES, SPORTS, STATUSES, cap, itemHealth } from "@/lib/gear";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Chip, Empty, ItemThumb, PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/gear/")({
  head: () => ({ meta: [{ title: "Gear wall — Gear Room" }] }),
  component: GearWall,
});

function GearWall() {
  const { data: items = [], isLoading } = useItems();
  const [q, setQ] = useState("");
  const [sport, setSport] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("visible");

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((i) => {
      if (status === "visible" ? i.status === "retired" : status !== "all" && i.status !== status) return false;
      if (sport && !i.sports.includes(sport)) return false;
      if (category !== "all" && i.category !== category) return false;
      if (s && ![i.name, i.brand, i.model, i.storage_location].some((f) => f?.toLowerCase().includes(s))) return false;
      return true;
    });
  }, [items, q, sport, category, status]);

  return (
    <div>
      <PageHeader
        eyebrow={`${items.filter((i) => i.status !== "retired").length} items`}
        title="Gear wall"
        action={
          <Button asChild size="lg" className="h-12 rounded-full px-5 shadow-card">
            <Link to="/gear/new">
              <Plus className="h-5 w-5" /> Add item
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name, brand, location…" value={q} onChange={(e) => setQ(e.target.value)} className="h-11 pl-10" />
        </div>
        <div className="flex gap-2">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-11 w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{cap(c)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-11 w-full sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="visible">In service</SelectItem>
              {STATUSES.map((c) => <SelectItem key={c} value={c}>{cap(c)}</SelectItem>)}
              <SelectItem value="all">Everything</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!sport} onClick={() => setSport(null)}>All sports</Chip>
        {SPORTS.map((s) => <Chip key={s} active={sport === s} onClick={() => setSport(sport === s ? null : s)}>{cap(s)}</Chip>)}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />)}
        </div>
      ) : shown.length === 0 ? (
        <Empty title={items.length ? "Nothing matches" : "Your gear wall is empty"}>
          {items.length ? "Try different filters." : "Add your first item — a photo makes the wall come alive."}
        </Empty>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((i) => {
            const h = itemHealth(i);
            return (
              <Link key={i.id} to="/gear/$id" params={{ id: i.id }} className="group overflow-hidden rounded-2xl bg-card shadow-card">
                <div className="relative">
                  <ItemThumb url={i.photo_url} name={i.name} className="aspect-square transition-transform duration-500 group-hover:scale-[1.03]" />
                  {i.quantity > 1 && (
                    <span className="num absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">×{i.quantity}</span>
                  )}
                  {(h.pastRetirement || i.status === "needs repair") && (
                    <span className="absolute left-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-destructive-foreground">
                      {h.pastRetirement ? "Past retirement" : "Needs repair"}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate font-semibold leading-tight">{i.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {[i.brand, i.weight_g ? `${i.weight_g} g` : null].filter(Boolean).join(" · ") || cap(i.category)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

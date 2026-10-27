import { useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import { useItems } from "@/lib/data";
import { cap } from "@/lib/gear";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ItemThumb } from "@/components/gear-ui";
import { cn } from "@/lib/utils";

export function ItemPicker({
  exclude,
  onPick,
  label = "Add items",
  sport,
}: {
  exclude: Set<string>;
  onPick: (ids: string[]) => void | Promise<void>;
  label?: string;
  sport?: string;
}) {
  const { data: items = [] } = useItems();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const list = useMemo(() => {
    const s = q.toLowerCase();
    return items
      .filter((i) => i.status !== "retired" && !exclude.has(i.id))
      .filter((i) => !s || i.name.toLowerCase().includes(s) || i.brand?.toLowerCase().includes(s))
      .sort((a, b) => Number(!!sport && b.sports.includes(sport)) - Number(!!sport && a.sports.includes(sport)));
  }, [items, q, exclude, sport]);

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSel(new Set()); }}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="h-11"><Plus className="h-4 w-4" /> {label}</Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader><DialogTitle>{label}</DialogTitle></DialogHeader>
        <Input placeholder="Search your gear" value={q} onChange={(e) => setQ(e.target.value)} className="h-11" />
        <div className="-mx-2 flex-1 overflow-y-auto">
          {list.map((i) => {
            const on = sel.has(i.id);
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => { const n = new Set(sel); if (on) n.delete(i.id); else n.add(i.id); setSel(n); }}
                className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left", on && "bg-primary/10")}
              >
                <ItemThumb url={i.photo_url} name={i.name} className="h-12 w-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{i.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{cap(i.category)}{i.sports.length ? " · " + i.sports.join(", ") : ""}</p>
                </div>
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border", on && "border-primary bg-primary text-primary-foreground")}>
                  {on && <Check className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
          {!list.length && <p className="p-6 text-center text-sm text-muted-foreground">No more gear to add.</p>}
        </div>
        <Button
          className="h-12"
          disabled={!sel.size}
          onClick={async () => { await onPick([...sel]); setOpen(false); setSel(new Set()); }}
        >
          Add {sel.size || ""} item{sel.size === 1 ? "" : "s"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

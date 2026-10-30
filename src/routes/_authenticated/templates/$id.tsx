import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItems, useTemplates } from "@/lib/data";
import { SPORTS, cap, formatWeight } from "@/lib/gear";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ItemThumb, PageHeader } from "@/components/gear-ui";
import { ItemPicker } from "@/components/ItemPicker";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/templates/$id")({
  head: () => ({ meta: [
    { title: "Template — Gear Room" },
    { name: "description", content: "Review your outdoor trip template." },
    { property: "og:title", content: "Template — Gear Room" },
    { property: "og:description", content: "Review your outdoor trip template." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: TemplateEdit,
});

function TemplateEdit() {
  const { id } = Route.useParams();
  const { data: templates } = useTemplates();
  const { data: items = [] } = useItems();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const t = templates?.find((x) => x.id === id);
  if (!t) return <p className="text-muted-foreground">Loading…</p>;
  const refresh = () => qc.invalidateQueries({ queryKey: ["templates"] });
  const byId = new Map(items.map((i) => [i.id, i]));
  const rows = t.items.map((ti) => ({ ti, item: byId.get(ti.item_id) })).filter((r) => r.item);
  const weight = rows.filter((r) => r.ti.mode === "always").reduce((s, r) => s + (r.item!.weight_g ?? 0) * r.item!.quantity, 0);

  const update = async (patch: { name?: string; sport?: string }) => {
    await supabase.from("trip_templates").update(patch).eq("id", id);
    refresh();
  };

  return (
    <div>
      <Link to="/templates" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Trip templates</Link>
      <PageHeader
        eyebrow={`${rows.length} items · ${formatWeight(weight)} base`}
        title={t.name}
        action={
          <Button variant="ghost" size="icon" aria-label="Delete template" onClick={async () => {
            if (!confirm("Delete this template?")) return;
            await supabase.from("trip_templates").delete().eq("id", id);
            await refresh();
            navigate({ to: "/templates" });
          }}><Trash2 className="h-5 w-5" /></Button>
        }
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px]">
        <Input defaultValue={t.name} onBlur={(e) => e.target.value !== t.name && update({ name: e.target.value })} className="h-11" />
        <Select value={t.sport} onValueChange={(v) => update({ sport: v })}>
          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>{SPORTS.map((s) => <SelectItem key={s} value={s}>{cap(s)}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Gear</h2>
        <ItemPicker
          sport={t.sport}
          exclude={new Set(t.items.map((i) => i.item_id))}
          onPick={async (ids) => {
            const { error } = await supabase.from("template_items").insert(ids.map((item_id) => ({ template_id: id, item_id, mode: "always" })));
            if (error) toast.error(error.message);
            refresh();
          }}
        />
      </div>

      <div className="divide-y rounded-2xl border bg-card">
        {rows.map(({ ti, item }) => (
          <div key={ti.id} className="flex items-center gap-3 p-3">
            <ItemThumb url={item!.photo_url} name={item!.name} className="h-12 w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item!.name}</p>
              <p className="text-xs text-muted-foreground">{cap(item!.category)}</p>
            </div>
            <div className="flex rounded-full bg-muted p-1 text-xs font-semibold">
              {(["always", "optional"] as const).map((m) => (
                <button
                  key={m}
                  onClick={async () => { await supabase.from("template_items").update({ mode: m }).eq("id", ti.id); refresh(); }}
                  className={cn("rounded-full px-3 py-1.5", ti.mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
                >
                  {cap(m)}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="icon" aria-label="Remove" onClick={async () => { await supabase.from("template_items").delete().eq("id", ti.id); refresh(); }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {!rows.length && <p className="p-8 text-center text-sm text-muted-foreground">Add gear from your wall.</p>}
      </div>
    </div>
  );
}

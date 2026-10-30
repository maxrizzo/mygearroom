import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTemplates } from "@/lib/data";
import { SPORTS, cap } from "@/lib/gear";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Empty, PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/templates/")({
  head: () => ({ meta: [
    { title: "Trip templates — Gear Room" },
    { name: "description", content: "Manage reusable outdoor trip packing templates." },
    { property: "og:title", content: "Trip templates — Gear Room" },
    { property: "og:description", content: "Manage reusable outdoor trip packing templates." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Templates,
});

function Templates() {
  const { data: templates = [] } = useTemplates();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [sport, setSport] = useState<string>("backpacking");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.from("trip_templates").insert({ name, sport }).select().single();
    if (error) return void toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ["templates"] });
    navigate({ to: "/templates/$id", params: { id: data.id } });
  }

  return (
    <div>
      <Link to="/pack" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Packing</Link>
      <PageHeader
        eyebrow="Trip types"
        title="Trip templates"
        action={
          <div className="flex gap-2">
            <Button asChild variant="secondary" className="h-11 hidden sm:inline-flex"><Link to="/trips/new">Plan a trip</Link></Button>
            <Dialog>
              <DialogTrigger asChild><Button className="h-11 rounded-full"><Plus className="h-4 w-4" /> New template</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>New template</DialogTitle></DialogHeader>
                <form onSubmit={create} className="space-y-4">
                  <Input required placeholder="e.g. Daily ski tour" value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
                  <Select value={sport} onValueChange={setSport}>
                    <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>{SPORTS.map((s) => <SelectItem key={s} value={s}>{cap(s)}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button className="h-11 w-full">Create</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />
      {templates.length === 0 ? (
        <Empty title="No templates yet">Create trip types like “Alpine climb” or “Overnight backpack” and map your gear to them.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {templates.map((t) => (
            <Link key={t.id} to="/templates/$id" params={{ id: t.id }} className="flex items-center justify-between rounded-2xl bg-card p-5 shadow-card">
              <div>
                <p className="eyebrow">{t.sport}</p>
                <p className="mt-1 font-display text-xl font-bold">{t.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t.items.filter((i) => i.mode === "always").length} always · {t.items.filter((i) => i.mode === "optional").length} optional
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
      <Button asChild variant="secondary" className="mt-6 h-12 w-full sm:hidden"><Link to="/trips/new">Plan a trip</Link></Button>
    </div>
  );
}

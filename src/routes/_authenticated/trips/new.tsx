import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { seedFromTemplate, useTemplates } from "@/lib/data";
import type { Stop } from "@/lib/weather";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/gear-ui";
import { ItineraryEditor } from "@/components/Itinerary";

export const Route = createFileRoute("/_authenticated/trips/new")({
  head: () => ({ meta: [
    { title: "New trip — Gear Room" },
    { name: "description", content: "Plan a new outdoor trip." },
    { property: "og:title", content: "New trip — Gear Room" },
    { property: "og:description", content: "Plan a new outdoor trip." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NewTrip,
});

function NewTrip() {
  const { data: templates = [] } = useTemplates();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState<string>("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [stops, setStops] = useState<Stop[]>([]);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (end < start) return void toast.error("End date is before start date");
    setBusy(true);
    const { data, error } = await supabase
      .from("trips")
      .insert({ name, template_id: templateId || null, start_date: start, end_date: end, itinerary: stops as never })
      .select()
      .single();
    if (error) { setBusy(false); return void toast.error(error.message); }
    if (templateId) await seedFromTemplate(data.id, templateId);
    await qc.invalidateQueries({ queryKey: ["trips"] });
    navigate({ to: "/trips/$id", params: { id: data.id } });
  }

  return (
    <div className="max-w-2xl">
      <Link to="/pack" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Back</Link>
      <PageHeader eyebrow="Plan" title="New trip" />
      <form onSubmit={save} className="space-y-6">
        <div className="space-y-2"><Label>Name</Label><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Haute Route, day 1–3" className="h-11" /></div>
        <div className="space-y-2">
          <Label>Template</Label>
          <Select value={templateId} onValueChange={setTemplateId}>
            <SelectTrigger className="h-11"><SelectValue placeholder="Choose a template" /></SelectTrigger>
            <SelectContent>{templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Start</Label><Input type="date" value={start} onChange={(e) => { setStart(e.target.value); if (end < e.target.value) setEnd(e.target.value); }} className="h-11" /></div>
          <div className="space-y-2"><Label>End</Label><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="h-11" /></div>
        </div>
        <div className="space-y-2"><Label>Itinerary</Label><ItineraryEditor stops={stops} onChange={setStops} defaultDate={start} /></div>
        <Button disabled={busy} size="lg" className="h-12 w-full">Create trip</Button>
      </form>
    </div>
  );
}

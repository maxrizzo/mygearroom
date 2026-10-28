import { useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { CATEGORIES, LAYER_TYPES, SPORTS, STATUSES, cap, isClothing, type ItemInsert } from "@/lib/gear";
import { uploadPhoto } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Chip, ItemThumb } from "@/components/gear-ui";
import { toast } from "sonner";

export type ItemDraft = ItemInsert;

export function ItemForm({
  initial,
  photoUrl,
  onSubmit,
  submitLabel,
}: {
  initial: ItemDraft;
  photoUrl?: string | null;
  onSubmit: (d: ItemDraft) => Promise<void>;
  submitLabel: string;
}) {
  const [d, setD] = useState<ItemDraft>(initial);
  const [preview, setPreview] = useState<string | null>(photoUrl ?? null);
  const [busy, setBusy] = useState(false);
  const camRef = useRef<HTMLInputElement>(null);
  const libRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof ItemDraft>(k: K, v: ItemDraft[K]) => setD((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v === "" ? null : Number(v));

  async function onFile(f?: File) {
    if (!f) return;
    setPreview(URL.createObjectURL(f));
    try {
      const path = await uploadPhoto(f);
      set("photo_path", path);
    } catch (e) {
      toast.error("Photo upload failed: " + (e as Error).message);
    }
  }

  return (
    <form
      className="grid gap-8 lg:grid-cols-[320px_1fr]"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onSubmit(d);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="space-y-3">
        <ItemThumb url={preview} name={d.name || "Item"} className="aspect-square rounded-2xl" />
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" className="h-11" onClick={() => camRef.current?.click()}>
            <Camera className="h-4 w-4" /> Camera
          </Button>
          <Button type="button" variant="secondary" className="h-11" onClick={() => libRef.current?.click()}>
            <ImagePlus className="h-4 w-4" /> Library
          </Button>
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <input ref={libRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>

      <div className="space-y-8">
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" className="sm:col-span-2">
            <Input required value={d.name} onChange={(e) => set("name", e.target.value)} className="h-11" />
          </Field>
          <Field label="Brand"><Input value={d.brand ?? ""} onChange={(e) => set("brand", e.target.value || null)} className="h-11" /></Field>
          <Field label="Model"><Input value={d.model ?? ""} onChange={(e) => set("model", e.target.value || null)} className="h-11" /></Field>
          <Field label="Category">
            <Select value={d.category ?? "other"} onValueChange={(v) => set("category", v)}>
              <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{cap(c)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={d.status ?? "active"} onValueChange={(v) => set("status", v)}>
              <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((c) => <SelectItem key={c} value={c}>{cap(c)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Sports" className="sm:col-span-2">
            <div className="flex flex-wrap gap-2">
              {SPORTS.map((s) => {
                const on = d.sports?.includes(s);
                return (
                  <Chip key={s} active={on} onClick={() => set("sports", on ? d.sports!.filter((x) => x !== s) : [...(d.sports ?? []), s])}>
                    {cap(s)}
                  </Chip>
                );
              })}
            </div>
          </Field>
          <Field label="Quantity"><Input type="number" min={1} value={d.quantity ?? 1} onChange={(e) => set("quantity", Number(e.target.value) || 1)} className="h-11 num" /></Field>
          <Field label="Weight per unit (g)"><Input type="number" min={0} value={d.weight_g ?? ""} onChange={(e) => set("weight_g", num(e.target.value))} className="h-11 num" /></Field>
          <Field label="Storage location" className="sm:col-span-2">
            <Input placeholder="e.g. garage bin 3" value={d.storage_location ?? ""} onChange={(e) => set("storage_location", e.target.value || null)} className="h-11" />
          </Field>
        </section>

        <section>
          <p className="eyebrow mb-3">Dates</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Purchased"><Input type="date" value={d.purchase_date ?? ""} onChange={(e) => set("purchase_date", e.target.value || null)} className="h-11" /></Field>
            <Field label="Manufactured"><Input type="date" value={d.manufacture_date ?? ""} onChange={(e) => set("manufacture_date", e.target.value || null)} className="h-11" /></Field>
            <Field label="Retire by"><Input type="date" value={d.retirement_date ?? ""} onChange={(e) => set("retirement_date", e.target.value || null)} className="h-11" /></Field>
          </div>
        </section>

        {isClothing(d.category ?? "") && (
          <section className="rounded-2xl bg-muted/60 p-4 sm:p-5">
            <p className="eyebrow mb-3">Clothing</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Layer type">
                <Select value={d.layer_type ?? ""} onValueChange={(v) => set("layer_type", v)}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Choose" /></SelectTrigger>
                  <SelectContent>{LAYER_TYPES.map((c) => <SelectItem key={c} value={c}>{cap(c)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Min °C"><Input type="number" value={d.temp_min ?? ""} onChange={(e) => set("temp_min", num(e.target.value))} className="h-11 num" /></Field>
              <Field label="Max °C"><Input type="number" value={d.temp_max ?? ""} onChange={(e) => set("temp_max", num(e.target.value))} className="h-11 num" /></Field>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Toggle label="Waterproof" checked={!!d.waterproof} onChange={(v) => set("waterproof", v)} />
              <Toggle label="Windproof" checked={!!d.windproof} onChange={(v) => set("windproof", v)} />
              <Toggle label="One per day" checked={!!d.per_day} onChange={(v) => set("per_day", v)} />
            </div>
          </section>
        )}

        <Field label="Notes"><Textarea rows={4} value={d.notes ?? ""} onChange={(e) => set("notes", e.target.value || null)} /></Field>

        <Button type="submit" size="lg" disabled={busy} className="h-12 w-full sm:w-auto sm:px-10">{submitLabel}</Button>
      </div>
    </form>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={"space-y-2 " + (className ?? "")}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex h-11 items-center justify-between rounded-lg border bg-card px-3 text-sm font-medium">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

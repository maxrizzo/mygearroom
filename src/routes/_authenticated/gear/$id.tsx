import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItems } from "@/lib/data";
import { formatMonths, itemHealth } from "@/lib/gear";
import { ItemForm } from "@/components/ItemForm";
import { PageHeader } from "@/components/gear-ui";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/gear/$id")({
  head: () => ({ meta: [
    { title: "Item — Gear Room" },
    { name: "description", content: "Review and update your outdoor gear." },
    { property: "og:title", content: "Item — Gear Room" },
    { property: "og:description", content: "Review and update your outdoor gear." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ItemPage,
});

function ItemPage() {
  const { id } = Route.useParams();
  const { data: items, isLoading } = useItems();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const item = items?.find((i) => i.id === id);
  if (isLoading && !item) return <p className="text-muted-foreground">Loading…</p>;
  if (!item) return <p>Item not found.</p>;
  const h = itemHealth(item);
  const { photo_url, id: _id, user_id: _u, created_at: _c, ...draft } = item;

  return (
    <div>
      <Link to="/gear" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Gear wall</Link>
      <PageHeader
        eyebrow={[item.brand, item.model].filter(Boolean).join(" ")}
        title={item.name}
        action={
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Delete item"><Trash2 className="h-5 w-5" /></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
                <AlertDialogDescription>It will also disappear from templates and trip lists. To keep history, set status to retired instead.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    await supabase.from("items").delete().eq("id", id);
                    await qc.invalidateQueries({ queryKey: ["items"] });
                    navigate({ to: "/gear" });
                  }}
                >Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        }
      />

      <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Age" value={h.ageMonths != null ? formatMonths(h.ageMonths) : "—"} />
        <Stat
          label={h.pastRetirement ? "Past retirement by" : "Life remaining"}
          value={h.remainingMonths != null ? formatMonths(h.remainingMonths) : "No date set"}
          danger={h.pastRetirement}
        />
        <Stat label="Total weight" value={item.weight_g ? `${item.weight_g * item.quantity} g` : "—"} />
      </section>

      <ItemForm
        key={item.id}
        initial={draft}
        photoUrl={photo_url}
        submitLabel="Save changes"
        onSubmit={async (d) => {
          const { error } = await supabase.from("items").update(d).eq("id", id);
          if (error) return void toast.error(error.message);
          await qc.invalidateQueries({ queryKey: ["items"] });
          toast.success("Saved");
        }}
      />
    </div>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className={"rounded-2xl border p-4 " + (danger ? "border-destructive/40 bg-destructive/10" : "bg-card")}>
      <p className="eyebrow">{label}</p>
      <p className={"mt-1 font-display text-xl font-bold " + (danger ? "text-destructive" : "")}>{value}</p>
    </div>
  );
}

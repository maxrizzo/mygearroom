import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ItemForm } from "@/components/ItemForm";
import { PageHeader } from "@/components/gear-ui";

export const Route = createFileRoute("/_authenticated/gear/new")({
  head: () => ({ meta: [
    { title: "Add item — Gear Room" },
    { name: "description", content: "Add outdoor gear to your Gear Room." },
    { property: "og:title", content: "Add item — Gear Room" },
    { property: "og:description", content: "Add outdoor gear to your Gear Room." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NewItem,
});

function NewItem() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  return (
    <div>
      <Link to="/gear" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Gear wall</Link>
      <PageHeader title="Add item" />
      <ItemForm
        submitLabel="Add to gear wall"
        autoIdentify
        initial={{ name: "", category: "other", sports: [], quantity: 1, status: "active" }}
        onSubmit={async (d) => {
          const { error } = await supabase.from("items").insert(d);
          if (error) return void toast.error(error.message);
          await qc.invalidateQueries({ queryKey: ["items"] });
          toast.success("Added");
          navigate({ to: "/gear" });
        }}
      />
    </div>
  );
}

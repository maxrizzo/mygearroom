import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/gear-ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Gear Room" }] }),
  component: Settings,
});

const THEMES = ["system", "light", "dark"] as const;

function applyTheme(t: string) {
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

function Settings() {
  const [email, setEmail] = useState("");
  const [theme, setTheme] = useState("system");
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    setTheme(localStorage.getItem("gearroom:theme") ?? "system");
  }, []);

  return (
    <div className="max-w-xl">
      <Link to="/logbook" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Logbook</Link>
      <PageHeader title="Settings" />
      <section className="mb-6 rounded-2xl border bg-card p-5">
        <p className="eyebrow">Account</p>
        <p className="mt-1 font-medium">{email}</p>
        <Button
          variant="secondary"
          className="mt-4 h-11"
          onClick={async () => {
            await qc.cancelQueries();
            qc.clear();
            Object.keys(localStorage).filter((k) => k.startsWith("gearroom:") && k !== "gearroom:theme").forEach((k) => localStorage.removeItem(k));
            await supabase.auth.signOut();
            navigate({ to: "/auth", replace: true });
          }}
        >Sign out</Button>
      </section>
      <section className="rounded-2xl border bg-card p-5">
        <p className="eyebrow mb-3">Appearance</p>
        <div className="flex rounded-full bg-muted p-1 text-sm font-semibold">
          {THEMES.map((t) => (
            <button key={t} onClick={() => { setTheme(t); localStorage.setItem("gearroom:theme", t); applyTheme(t); }} className={cn("flex-1 rounded-full px-3 py-2 capitalize", theme === t ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{t}</button>
          ))}
        </div>
      </section>
    </div>
  );
}

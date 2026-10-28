import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Backpack, BookOpen, LayoutGrid, ListChecks, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { flushQueue } from "@/lib/offline";
import { useProfile } from "@/lib/data";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      throw redirect({ to: "/auth" });
    }
  },
  component: Layout,
});

const NAV = [
  { to: "/gear", label: "Gear wall", icon: LayoutGrid },
  { to: "/templates", label: "Templates", icon: ListChecks },
  { to: "/pack", label: "Packing", icon: Backpack },
  { to: "/logbook", label: "Logbook", icon: BookOpen },
] as const;

function Layout() {
  const qc = useQueryClient();
  const [online, setOnline] = useState(true);
  const { data: profile } = useProfile();
  const name = profile?.display_name || "Profile";


  useEffect(() => {
    setOnline(navigator.onLine);
    const sync = async () => {
      setOnline(true);
      const n = await flushQueue();
      if (n) toast.success(`Synced ${n} offline change${n > 1 ? "s" : ""}`);
      qc.invalidateQueries();
    };
    const off = () => setOnline(false);
    window.addEventListener("online", sync);
    window.addEventListener("offline", off);
    if (navigator.onLine) flushQueue();
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", off);
    };
  }, [qc]);

  return (
    <div className="min-h-screen bg-background md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-sidebar px-4 py-6 md:flex">
        <Link to="/gear" className="mb-10 flex items-center gap-2 px-2">
          <img src="/favicon.png" alt="" width={28} height={28} className="rounded-md" />
          <span className="font-display text-lg font-bold">Gear Room</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "!bg-primary/12 !text-primary-ink" }}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      {!online && (
        <div className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-foreground py-1.5 text-xs font-medium text-background">
          <WifiOff className="h-3.5 w-3.5" /> Offline — changes will sync when you're back online
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pb-safe pt-6 sm:px-6 md:pb-12 md:pt-10">
        <header className="mb-6 flex justify-end">
          <Button asChild variant="ghost" className="h-auto max-w-full gap-3 py-2" >
            <Link to="/settings" aria-label="Profile and settings">
              <ProfileAvatar url={profile?.avatar_url} name={profile?.display_name ?? ""} />
              <span className="max-w-48 truncate text-sm font-semibold">{name}</span>
            </Link>
          </Button>
        </header>
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="grid grid-cols-5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground"
              activeProps={{ className: "!text-primary-ink" }}
            >
              <Icon className="h-6 w-6" />
              {label}
            </Link>
          ))}
          <Link to="/settings" aria-label="Profile and settings" className="flex min-w-0 flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground" activeProps={{ className: "!text-primary-ink" }}>
            <ProfileAvatar url={profile?.avatar_url} name={profile?.display_name ?? ""} className="h-6 w-6" />
            <span className="w-full truncate px-1 text-center">{name}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Gear Room — your gear, ready for the trip" },
      { name: "description", content: "Catalogue your outdoor gear and get packed for every trip." },
      { property: "og:title", content: "Gear Room" },
      { property: "og:description", content: "Catalogue your outdoor gear and get packed for every trip." },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/gear", replace: true });
    });
  }, [navigate]);

  return (
    <main className="flex min-h-screen flex-col justify-between bg-background px-6 py-10 sm:px-12">
      <div className="flex items-center gap-2">
        <img src="/favicon.png" alt="" width={28} height={28} className="rounded-md" />
        <span className="font-display text-lg font-bold">Gear Room</span>
      </div>
      <div className="max-w-2xl">
        <p className="eyebrow mb-4">Outdoor gear · Trips · Packing</p>
        <h1 className="text-5xl font-extrabold leading-[0.95] sm:text-7xl">
          Everything you own.
          <br />
          <span className="text-primary-ink">Ready when you go.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-muted-foreground">
          Your gear wall, trip templates, weather-aware packing lists and a logbook of where it all went.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 px-8 text-base">
          <Link to="/auth">Enter the gear room</Link>
        </Button>
      </div>
      <p className="eyebrow">Private · just for you</p>
    </main>
  );
}

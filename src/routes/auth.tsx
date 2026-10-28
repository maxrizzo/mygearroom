import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Sign in — Gear Room" },
      { name: "description", content: "Sign in to your Gear Room." },
      { property: "og:title", content: "Sign in — Gear Room" },
      { property: "og:description", content: "Sign in to your Gear Room." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/gear", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/gear", replace: true });
      } else if (mode === "up") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/gear" },
        });
        if (error) throw error;
        setSent("Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent("If that email has an account, a reset link is on its way.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex items-center gap-2">
          <img src="/favicon.png" alt="" width={32} height={32} className="rounded-lg" />
          <span className="font-display text-xl font-bold">Gear Room</span>
        </div>
        <h1 className="text-3xl font-extrabold">
          {mode === "in" ? "Welcome back" : mode === "up" ? "Create your gear room" : "Reset password"}
        </h1>
        {sent ? (
          <p className="mt-6 rounded-xl bg-muted p-4 text-sm">{sent}</p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required className="h-12" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {mode !== "reset" && (
              <div className="space-y-2">
                <Label htmlFor="pw">Password</Label>
                <Input id="pw" type="password" required minLength={6} className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            )}
            <Button type="submit" disabled={busy} className="h-12 w-full text-base">
              {mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}
            </Button>
          </form>
        )}
        <div className="mt-6 flex flex-col gap-2 text-sm text-muted-foreground">
          {mode !== "in" && (
            <button className="text-left hover:text-foreground" onClick={() => { setMode("in"); setSent(null); }}>
              Already have an account? <span className="text-primary-ink font-medium">Sign in</span>
            </button>
          )}
          {mode !== "up" && (
            <button className="text-left hover:text-foreground" onClick={() => { setMode("up"); setSent(null); }}>
              New here? <span className="text-primary-ink font-medium">Create an account</span>
            </button>
          )}
          {mode === "in" && (
            <button className="text-left hover:text-foreground" onClick={() => { setMode("reset"); setSent(null); }}>
              Forgot password?
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

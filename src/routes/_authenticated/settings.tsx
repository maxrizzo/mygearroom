import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/gear-ui";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { profileKey, saveProfile, uploadPhoto, useProfile } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Profile and settings — Gear Room" },
    { name: "description", content: "Manage your Gear Room account name, profile photo and appearance." },
    { property: "og:title", content: "Profile and settings — Gear Room" },
    { property: "og:description", content: "Your personal Gear Room profile and preferences." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Settings,
});

const THEMES = ["system", "light", "dark"] as const;

function applyTheme(t: string) {
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

function Settings() {
  const { data: profile, isPending, error } = useProfile();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState("system");
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    setTheme(localStorage.getItem("gearroom:theme") ?? "system");
  }, []);
  useEffect(() => { if (profile) setName(profile.display_name); }, [profile?.display_name]);
  useEffect(() => {
    if (!photo) { setPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    let uploaded: string | null = null;
    try {
      uploaded = photo ? await uploadPhoto(photo) : null;
      const path = uploaded ?? (removePhoto ? null : profile.avatar_path);
      await saveProfile(profile.id, name, path);
      await qc.invalidateQueries({ queryKey: profileKey });
      setPhoto(null);
      setRemovePhoto(false);
      if (profile.avatar_path && profile.avatar_path !== path) {
        await supabase.storage.from("gear-photos").remove([profile.avatar_path]);
      }
      toast.success("Profile saved");
    } catch (err) {
      if (uploaded) await supabase.storage.from("gear-photos").remove([uploaded]);
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile. Try again.");
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-xl">
      <Link to="/gear" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Gear wall</Link>
      <PageHeader title="Profile & settings" />
      <section className="mb-6 border-b pb-6">
        <p className="eyebrow mb-4">Account</p>
        {error && <p role="alert" className="mb-4 text-sm text-destructive">Couldn't load your profile. Please refresh.</p>}
        <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <ProfileAvatar url={preview ?? (removePhoto ? null : profile?.avatar_url)} name={name} className="h-20 w-20" />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={saving || isPending} onClick={() => fileInput.current?.click()}><Camera /> {profile?.avatar_path || photo ? "Change photo" : "Add photo"}</Button>
              {(photo || (profile?.avatar_path && !removePhoto)) && <Button type="button" variant="ghost" disabled={saving} onClick={() => { setPhoto(null); setRemovePhoto(true); }}><Trash2 /> Remove</Button>}
            </div>
            <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Profile photo" onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (!file.type.startsWith("image/")) { toast.error("Choose an image file."); return; }
              if (file.size > 10 * 1024 * 1024) { toast.error("Choose a photo smaller than 10 MB."); return; }
              setPhoto(file); setRemovePhoto(false);
            }} />
          </div>
          <label htmlFor="profile-name" className="mb-2 block text-sm font-medium">Name</label>
          <Input id="profile-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} disabled={saving || isPending} className="h-11" />
          <p className="mt-3 break-all text-sm text-muted-foreground">{profile?.email}</p>
          <Button type="submit" className="mt-4 h-11" disabled={saving || !profile}>{saving ? <Loader2 className="animate-spin" /> : <Save />} {saving ? "Saving…" : "Save profile"}</Button>
        </form>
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
      <section>
        <p className="eyebrow mb-3">Appearance</p>
        <div className="flex rounded-full bg-muted p-1 text-sm font-semibold">
          {THEMES.map((t) => (
            <Button variant="ghost" key={t} onClick={() => { setTheme(t); localStorage.setItem("gearroom:theme", t); applyTheme(t); }} className={cn("flex-1 rounded-full px-3 py-2 capitalize", theme === t ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{t}</Button>
          ))}
        </div>
      </section>
    </div>
  );
}

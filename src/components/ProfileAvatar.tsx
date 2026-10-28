import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProfileAvatar({ url, name, className }: { url?: string | null | undefined; name: string; className?: string }) {
  return (
    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground", className)}>
      {url ? <img src={url} alt={`${name || "Your"} profile photo`} className="h-full w-full object-cover" /> : name.trim() ? <span className="text-sm font-semibold">{name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span> : <UserRound className="h-5 w-5" />}
    </span>
  );
}
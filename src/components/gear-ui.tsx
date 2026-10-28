import type { ReactNode } from "react";
import { Mountain } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function ItemThumb({ url, name, className }: { url: string | null | undefined; name: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden bg-muted", className)}>
      {url ? (
        <img src={url} alt={name} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
          <Mountain className="h-1/3 w-1/3" strokeWidth={1.25} />
        </div>
      )}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean | undefined; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
      <Mountain className="mx-auto mb-4 h-10 w-10 text-muted-foreground/60" strokeWidth={1.25} />
      <p className="font-display text-lg font-semibold">{title}</p>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

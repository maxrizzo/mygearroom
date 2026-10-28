import { supabase } from "@/integrations/supabase/client";

const PREFIX = "gearroom:";
const QUEUE = PREFIX + "queue";

/** Runs a fetcher; caches the result so it can be served when offline. */
export async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  try {
    const v = await fn();
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(v));
    } catch {
      /* storage full */
    }
    return v;
  } catch (e) {
    const c = typeof localStorage !== "undefined" ? localStorage.getItem(PREFIX + key) : null;
    if (c) return JSON.parse(c) as T;
    throw e;
  }
}

export function readCache<T>(key: string): T | undefined {
  if (typeof localStorage === "undefined") return undefined;
  const c = localStorage.getItem(PREFIX + key);
  return c ? (JSON.parse(c) as T) : undefined;
}

type Op = { table: "trip_items" | "trips"; id: string; patch: Record<string, unknown> };

function getQueue(): Op[] {
  return JSON.parse(localStorage.getItem(QUEUE) ?? "[]");
}

export function pendingCount() {
  return typeof localStorage === "undefined" ? 0 : getQueue().length;
}

/** Update a row; if offline (or the request fails), queue it for later sync. */
export async function updateRow(table: Op["table"], id: string, patch: Record<string, unknown>) {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    enqueue({ table, id, patch });
    return { queued: true };
  }
  const { error } = await supabase.from(table).update(patch as never).eq("id", id);
  if (error) {
    enqueue({ table, id, patch });
    return { queued: true };
  }
  return { queued: false };
}

function enqueue(op: Op) {
  const q = getQueue();
  const existing = q.find((o) => o.table === op.table && o.id === op.id);
  if (existing) Object.assign(existing.patch, op.patch);
  else q.push(op);
  localStorage.setItem(QUEUE, JSON.stringify(q));
}

export async function flushQueue() {
  const q = getQueue();
  if (!q.length) return 0;
  const left: Op[] = [];
  for (const op of q) {
    const { error } = await supabase.from(op.table).update(op.patch as never).eq("id", op.id);
    if (error) left.push(op);
  }
  localStorage.setItem(QUEUE, JSON.stringify(left));
  return q.length - left.length;
}

export function writeCache(key: string, v: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

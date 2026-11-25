// Browser-side API helper. The team cookie is httpOnly, so it rides along automatically.
import type { Slot } from "@/lib/registry";

export type Phase = "ready" | "playing" | "volunteer" | "timeup" | "finished" | "eliminated";

export type PlayerState = {
  name: string;
  phase: Phase;
  serverNow: number;
  startedAt: number | null;
  deadline: number | null;
  finishedAt: number | null;
  score: number;
  completed: number;
  acked: number;
  totalSlots: number;
  current: Slot | null;
  hints: string[];
  hintCosts: number[];
  violations: number;
  maxViolations: number;
};

export class HttpError extends Error {
  constructor(public status: number, public code: string, public data: Record<string, unknown>) {
    super(code);
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    credentials: "same-origin",
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new HttpError(res.status, String(data.error ?? `http-${res.status}`), data);
  return data as T;
}

/** mm:ss (or h:mm:ss) from milliseconds, never negative. */
export function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
}

import "server-only";
import { Redis } from "@upstash/redis";

// The only storage layer. Upstash Redis in production; an in-memory stand-in
// for local development when no Redis env vars are set (data lost on restart).
//
// Env vars (either naming works):
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN   (Upstash console)
//   KV_REST_API_URL        / KV_REST_API_TOKEN          (Vercel integration)

export interface Store {
  get(k: string): Promise<string | null>;
  /** Returns true if the value was written (false when `nx` and the key exists). */
  set(k: string, v: string, opts?: { nx?: boolean; px?: number }): Promise<boolean>;
  del(...keys: string[]): Promise<void>;
  incr(k: string): Promise<number>;
  pexpire(k: string, ms: number): Promise<void>;
  /** Remaining ms, or a negative number when the key is missing / has no expiry. */
  pttl(k: string): Promise<number>;
  hgetall(k: string): Promise<Record<string, string>>;
  hgetallMany(keys: string[]): Promise<Record<string, string>[]>;
  hget(k: string, f: string): Promise<string | null>;
  hset(k: string, obj: Record<string, string | number>): Promise<void>;
  hsetnx(k: string, f: string, v: string | number): Promise<boolean>;
  hincrby(k: string, f: string, n: number): Promise<number>;
  hdel(k: string, ...fields: string[]): Promise<void>;
  hlen(k: string): Promise<number>;
  hvals(k: string): Promise<string[]>;
  sadd(k: string, member: string): Promise<boolean>;
  scard(k: string): Promise<number>;
  lpush(k: string, v: string): Promise<void>;
  ltrim(k: string, start: number, stop: number): Promise<void>;
  lrange(k: string, start: number, stop: number): Promise<string[]>;
}

const str = (v: unknown) => (v == null ? null : String(v));

/**
 * HGETALL result → plain object. With automaticDeserialization: false, Upstash returns the
 * raw Redis reply, a flat [field, value, field, value, …] array; accept objects too.
 */
function strRecord(h: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (Array.isArray(h)) {
    for (let i = 0; i + 1 < h.length; i += 2) out[String(h[i])] = String(h[i + 1]);
  } else if (h && typeof h === "object") {
    for (const [k, v] of Object.entries(h)) out[k] = String(v);
  }
  return out;
}

class UpstashStore implements Store {
  constructor(private r: Redis) {}
  async get(k: string) { return str(await this.r.get(k)); }
  async set(k: string, v: string, o: { nx?: boolean; px?: number } = {}) {
    let res: unknown;
    if (o.nx && o.px) res = await this.r.set(k, v, { nx: true, px: o.px });
    else if (o.nx) res = await this.r.set(k, v, { nx: true });
    else if (o.px) res = await this.r.set(k, v, { px: o.px });
    else res = await this.r.set(k, v);
    return res === "OK";
  }
  async del(...keys: string[]) { if (keys.length) await this.r.del(...keys); }
  incr(k: string) { return this.r.incr(k); }
  async pexpire(k: string, ms: number) { await this.r.pexpire(k, ms); }
  pttl(k: string) { return this.r.pttl(k); }
  async hgetall(k: string) { return strRecord(await this.r.hgetall(k)); }
  async hgetallMany(keys: string[]) {
    if (!keys.length) return [];
    const p = this.r.pipeline();
    for (const k of keys) p.hgetall(k);
    const res = (await p.exec()) as unknown[];
    return res.map(strRecord);
  }
  async hget(k: string, f: string) { return str(await this.r.hget(k, f)); }
  async hset(k: string, obj: Record<string, string | number>) { await this.r.hset(k, obj); }
  async hsetnx(k: string, f: string, v: string | number) { return (await this.r.hsetnx(k, f, v)) === 1; }
  hincrby(k: string, f: string, n: number) { return this.r.hincrby(k, f, n); }
  async hdel(k: string, ...fields: string[]) { if (fields.length) await this.r.hdel(k, ...fields); }
  hlen(k: string) { return this.r.hlen(k); }
  async hvals(k: string) { return ((await this.r.hvals(k)) as unknown[]).map(String); }
  async sadd(k: string, m: string) { return (await this.r.sadd(k, m)) === 1; }
  scard(k: string) { return this.r.scard(k); }
  async lpush(k: string, v: string) { await this.r.lpush(k, v); }
  async ltrim(k: string, a: number, b: number) { await this.r.ltrim(k, a, b); }
  async lrange(k: string, a: number, b: number) { return ((await this.r.lrange(k, a, b)) as unknown[]).map(String); }
}

type Entry = { v: string | Map<string, string> | Set<string> | string[]; exp?: number };

/** Single-process stand-in for local dev only. Each method is synchronous, so it is atomic. */
class MemoryStore implements Store {
  private m = new Map<string, Entry>();
  private live(k: string) {
    const e = this.m.get(k);
    if (e?.exp && e.exp <= Date.now()) { this.m.delete(k); return undefined; }
    return e;
  }
  private hash(k: string, create = false) {
    let e = this.live(k);
    if (!e && create) { e = { v: new Map() }; this.m.set(k, e); }
    return e?.v as Map<string, string> | undefined;
  }
  async get(k: string) { const v = this.live(k)?.v; return typeof v === "string" ? v : null; }
  async set(k: string, v: string, o: { nx?: boolean; px?: number } = {}) {
    if (o.nx && this.live(k)) return false;
    this.m.set(k, { v, exp: o.px ? Date.now() + o.px : undefined });
    return true;
  }
  async del(...keys: string[]) { for (const k of keys) this.m.delete(k); }
  async incr(k: string) {
    const e = this.live(k);
    const n = (e ? Number(e.v) : 0) + 1;
    this.m.set(k, { v: String(n), exp: e?.exp });
    return n;
  }
  async pexpire(k: string, ms: number) { const e = this.live(k); if (e) e.exp = Date.now() + ms; }
  async pttl(k: string) { const e = this.live(k); return !e ? -2 : e.exp ? e.exp - Date.now() : -1; }
  async hgetall(k: string) { return Object.fromEntries(this.hash(k) ?? []); }
  async hgetallMany(keys: string[]) { return Promise.all(keys.map((k) => this.hgetall(k))); }
  async hget(k: string, f: string) { return this.hash(k)?.get(f) ?? null; }
  async hset(k: string, obj: Record<string, string | number>) {
    const h = this.hash(k, true)!;
    for (const [f, v] of Object.entries(obj)) h.set(f, String(v));
  }
  async hsetnx(k: string, f: string, v: string | number) {
    const h = this.hash(k, true)!;
    if (h.has(f)) return false;
    h.set(f, String(v));
    return true;
  }
  async hincrby(k: string, f: string, n: number) {
    const h = this.hash(k, true)!;
    const v = Number(h.get(f) ?? 0) + n;
    h.set(f, String(v));
    return v;
  }
  async hdel(k: string, ...fields: string[]) { const h = this.hash(k); for (const f of fields) h?.delete(f); }
  async hlen(k: string) { return this.hash(k)?.size ?? 0; }
  async hvals(k: string) { return [...(this.hash(k)?.values() ?? [])]; }
  async sadd(k: string, m: string) {
    let e = this.live(k);
    if (!e) { e = { v: new Set() }; this.m.set(k, e); }
    const s = e.v as Set<string>;
    if (s.has(m)) return false;
    s.add(m);
    return true;
  }
  async scard(k: string) { return (this.live(k)?.v as Set<string> | undefined)?.size ?? 0; }
  async lpush(k: string, v: string) {
    let e = this.live(k);
    if (!e) { e = { v: [] }; this.m.set(k, e); }
    (e.v as string[]).unshift(v);
  }
  async ltrim(k: string, a: number, b: number) { const e = this.live(k); if (e) e.v = (e.v as string[]).slice(a, b + 1); }
  async lrange(k: string, a: number, b: number) { return ((this.live(k)?.v as string[] | undefined) ?? []).slice(a, b + 1); }
}

const g = globalThis as unknown as { __bbStore?: Store };

export function store(): Store {
  if (g.__bbStore) return g.__bbStore;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    g.__bbStore = new UpstashStore(new Redis({ url, token, automaticDeserialization: false }));
  } else if (process.env.NODE_ENV !== "production") {
    console.warn("[store] No Upstash env vars: using in-memory store (dev only, data is lost on restart).");
    g.__bbStore = new MemoryStore();
  } else {
    throw new Error("Redis is not configured: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN");
  }
  return g.__bbStore;
}

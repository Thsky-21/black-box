import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";

export class ApiError extends Error {
  constructor(public status: number, public code: string, public extra?: Record<string, unknown>) {
    super(code);
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Wraps a route handler: JSON body for plain objects, uniform `{ error }` replies, no leaking of internals. */
export function route(handler: (req: NextRequest) => Promise<Response | object>) {
  return async (req: NextRequest): Promise<Response> => {
    try {
      const res = await handler(req);
      return res instanceof Response ? res : json(res);
    } catch (e) {
      unstable_rethrow(e); // let Next's internal signals (e.g. "dynamic, skip prerender") through
      if (e instanceof ApiError) return json({ error: e.code, ...e.extra }, e.status);
      // Never log request bodies (they may contain answers).
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}:`, e instanceof Error ? e.message : "unknown error");
      return json({ error: "server-error" }, 500);
    }
  };
}

/**
 * Parses a small JSON object body. Requiring `application/json` also blocks
 * cross-site form posts (they cannot set that content type without CORS).
 */
export async function readJson(req: NextRequest, maxBytes = 4096): Promise<Record<string, unknown>> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "json-required");
  }
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "too-large");
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(400, "bad-json");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "bad-json");
  return body as Record<string, unknown>;
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

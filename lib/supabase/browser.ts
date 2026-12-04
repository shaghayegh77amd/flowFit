"use client";
import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const REST_BASE = `${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/`;

/**
 * Sends PATCH requests through /api/rest-patch as POST, because some networks drop
 * HTTP PATCH from the browser entirely ("Failed to fetch"). Everything else goes
 * straight to Supabase. See app/api/rest-patch/route.ts.
 */
const patchSafeFetch: typeof fetch = (input, init) => {
  const request = input instanceof Request ? input : null;
  const url = request ? request.url : String(input);
  const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
  if (method !== "PATCH" || !url.startsWith(REST_BASE)) return fetch(input, init);
  const target = new URL(url);
  const headers = new Headers(init?.headers ?? request?.headers);
  headers.set("x-fitflow-patch-target", target.pathname + target.search);
  return fetch("/api/rest-patch", { method: "POST", headers, body: init?.body, signal: init?.signal });
};

export function createClient() {
  return createBrowserClient(
    SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { global: { fetch: patchSafeFetch } },
  );
}

import { NextRequest } from "next/server";

// Some networks (VPNs, proxies, filtering tools) silently drop HTTP PATCH from the
// browser, which breaks every Supabase `.update()`. The browser client sends those
// requests here as POST and this route replays them as PATCH from the server.
// It forwards the caller's own JWT, so Row Level Security is unchanged, and it only
// reaches this project's PostgREST API — it is not a general-purpose proxy.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "");
const FORWARDED_REQUEST = ["apikey", "authorization", "content-type", "content-profile", "accept", "accept-profile", "prefer", "x-client-info"];
const FORWARDED_RESPONSE = ["content-type", "content-range", "preference-applied"];

export async function POST(request: NextRequest) {
  const target = request.headers.get("x-fitflow-patch-target") ?? "";
  // Only a path + query on the REST API of this project.
  if (!target.startsWith("/rest/v1/") || target.includes("..") || /[\r\n]/.test(target)) {
    return Response.json({ message: "Invalid patch target" }, { status: 400 });
  }
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.get("apikey")) return Response.json({ message: "Missing apikey" }, { status: 401 });

  const upstream = await fetch(`${SUPABASE_URL}${target}`, { method: "PATCH", headers, body: await request.text(), cache: "no-store" });
  const out = new Headers();
  for (const name of FORWARDED_RESPONSE) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(upstream.status === 204 ? null : await upstream.text(), { status: upstream.status, headers: out });
}

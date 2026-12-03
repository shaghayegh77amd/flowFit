import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "coach" | "student";

export async function getIdentity() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return null;
  return { supabase, user, profile: profile as { id: string; full_name: string; role: Role } };
}

export async function requireRole(role: Role) {
  const identity = await getIdentity();
  if (!identity) redirect("/login");
  if (identity.profile.role !== role) redirect(identity.profile.role === "coach" ? "/coach" : "/student");
  return identity;
}

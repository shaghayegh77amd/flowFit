import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "coach" | "student";

/**
 * One account can hold both capabilities: coach access comes from the profile
 * role, student access from being linked to a coach (an accepted invitation).
 * Cached per request so layouts and pages share one lookup.
 */
export const getIdentity = cache(async () => {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const [{ data: profile, error: profileError }, { data: link }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role").eq("id", user.id).single(),
    supabase.from("coach_students").select("coach_id").eq("student_id", user.id).maybeSingle(),
  ]);
  if (profileError || !profile) return null;
  const typed = profile as { id: string; full_name: string; role: Role };
  const roles = { coach: typed.role === "coach", student: Boolean(link) || typed.role === "student" };
  return { supabase, user, profile: typed, roles };
});

export function homeFor(roles: Record<Role, boolean>) {
  return roles.coach ? "/coach" : roles.student ? "/student" : "/login";
}

export async function requireRole(role: Role) {
  const identity = await getIdentity();
  if (!identity) redirect("/login");
  if (!identity.roles[role]) redirect(homeFor(identity.roles));
  return identity;
}

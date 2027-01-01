import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DashboardMembership } from "@/lib/dashboard-access";

export type DashboardContext = {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  user: User | null;
  role?: string;
  memberships: DashboardMembership[];
};

export async function getDashboardContext(): Promise<DashboardContext> {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { supabase, user: null, memberships: [] };
  const [profileResult, membershipResult] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle(),
    supabase.from("organisation_members").select("organisation_id, role").eq("user_id", userData.user.id),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (membershipResult.error) throw membershipResult.error;
  return {
    supabase,
    user: userData.user,
    role: profileResult.data?.role ?? "community_member",
    memberships: membershipResult.data ?? [],
  };
}

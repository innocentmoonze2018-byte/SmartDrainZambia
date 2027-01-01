import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let email: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    email = data.user?.email ?? (data.user ? "Authorised user" : null);
  } catch {
    // Configuration and session errors both lead to the same safe login path.
  }
  if (!email) redirect("/login?next=/dashboard");
  return <DashboardShell email={email}>{children}</DashboardShell>;
}

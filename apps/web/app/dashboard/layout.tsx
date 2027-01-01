import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { getDashboardContext } from "@/lib/dashboard-auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let context: Awaited<ReturnType<typeof getDashboardContext>>;
  try {
    context = await getDashboardContext();
  } catch {
    redirect("/login?next=/dashboard");
  }
  if (!context.user) redirect("/login?next=/dashboard");
  return <DashboardShell email={context.user.email ?? "Authorised user"} role={context.role} memberships={context.memberships}>{children}</DashboardShell>;
}

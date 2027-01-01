import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AccessDenied } from "./access-denied";
import { canAccessDashboardModule } from "@/lib/dashboard-access";
import { getDashboardContext } from "@/lib/dashboard-auth";

export async function DashboardModuleGuard({ module, children }: { module: string; children: ReactNode }) {
  const context = await getDashboardContext().catch(() => null);
  const next = `/dashboard${module === "overview" ? "" : `/${module}`}`;
  if (!context?.user) redirect(`/login?next=${next}`);
  if (!canAccessDashboardModule(module, context.role, context.memberships)) return <AccessDenied />;
  return children;
}

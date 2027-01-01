import type { Metadata } from "next";
import { DashboardModuleGuard } from "@/components/dashboard-module-guard";
import { IncidentManager } from "@/components/incident-manager";

export const metadata: Metadata = { title: "Incident management" };
export default function DashboardIncidentsPage() {
  return <DashboardModuleGuard module="incidents"><IncidentManager /></DashboardModuleGuard>;
}

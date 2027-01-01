import type { Metadata } from "next";
import { IncidentManager } from "@/components/incident-manager";

export const metadata: Metadata = { title: "Incident management" };
export default function DashboardIncidentsPage() {
  return <IncidentManager />;
}

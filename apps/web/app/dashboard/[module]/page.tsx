import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DashboardModuleGuard } from "@/components/dashboard-module-guard";
import { DashboardResource } from "@/components/dashboard-resource";

const modules: Record<string, { resource: string; title: string; description: string }> = {
  assets: { resource: "assets", title: "Drainage asset management", description: "Review documented channels, culverts, inlets and other drainage assets with source and verification labels." },
  inspections: { resource: "inspections", title: "Inspection management", description: "Track assigned field inspections, due dates, completion and technical findings." },
  maintenance: { resource: "maintenance", title: "Maintenance management", description: "Monitor recommended and active maintenance activities, responsible organisations and completion records." },
  users: { resource: "users", title: "User management", description: "Review platform profiles and roles visible to your authorised organisation or system role." },
  organisations: { resource: "organisations", title: "Organisation management", description: "Review organisations and the records they are permitted to manage." },
  analytics: { resource: "analytics", title: "Analytics and reports", description: "Explore incident, inspection and maintenance patterns calculated from real database records." },
  data: { resource: "data", title: "Data management", description: "Review data sources, providers, licences, attribution and verification provenance." },
  notifications: { resource: "notifications", title: "Notifications", description: "Review status, inspection, maintenance and system notifications for your account." },
  audit: { resource: "audit", title: "Audit logs", description: "Review authorised audit events and the entities they affected." },
  history: { resource: "history", title: "Status history", description: "Review report status transitions, explanations and timestamps visible to your authorised role." },
  settings: { resource: "settings", title: "Settings", description: "Review your profile, platform role and organisation memberships." },
};

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module } = await params;
  return { title: modules[module]?.title ?? "Dashboard" };
}

export default async function DashboardModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const config = modules[module];
  if (!config) notFound();
  return <DashboardModuleGuard module={module}><DashboardResource resource={config.resource} title={config.title} description={config.description} /></DashboardModuleGuard>;
}

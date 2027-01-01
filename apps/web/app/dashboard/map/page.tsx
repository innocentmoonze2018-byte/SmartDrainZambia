import type { Metadata } from "next";
import { DashboardModuleGuard } from "@/components/dashboard-module-guard";
import { PageHeading } from "@/components/design-primitives";
import { MapExplorer } from "@/components/map-explorer";

export const metadata: Metadata = { title: "GIS map" };

export default function DashboardMapPage() {
  return (
    <DashboardModuleGuard module="map">
      <div>
        <PageHeading eyebrow="Geospatial workspace" title="Interactive drainage GIS." description="Explore incident and asset layers visible to your authorised role, with source and verification context." />
        <div className="mt-7"><MapExplorer endpoint="/api/dashboard/map" privateView /></div>
      </div>
    </DashboardModuleGuard>
  );
}

import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { incidentCategories } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("incident_categories")
      .select("id, slug, name, description, sort_order")
      .eq("active", true)
      .order("sort_order");
    if (error) throw error;
    return NextResponse.json({ categories: data ?? [], source: "database" });
  } catch {
    // These are the legitimate reference categories from the seed migration,
    // not invented incident records.
    return NextResponse.json({ categories: incidentCategories, source: "reference" });
  }
}

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { generateReport } from "@/lib/actions/reports";
import { ReportClient } from "./client";

interface Props {
  params: { id: string; productId: string };
}

export default async function ReportPage({ params }: Props) {
  const supabase = createServerSupabaseClient();

  // Get existing report or generate new one
  let { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("product_id", params.productId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!report) {
    // Auto-generate on first visit
    const result = await generateReport(params.productId, params.id);
    if (result.error || !result.report) {
      notFound();
    }
    report = result.report;
  }

  // Get subscription to check feature gating
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("plan")
    .eq("workspace_id", params.id)
    .single();

  return (
    <ReportClient
      report={report}
      workspaceId={params.id}
      productId={params.productId}
      plan={subscription?.plan ?? "free"}
    />
  );
}

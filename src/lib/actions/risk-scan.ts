"use server";

import { scanTextForRisks, getRiskSummary } from "@/lib/risk-engine";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

export async function performRiskScan(input: {
  text: string;
  productId: string;
  workspaceId: string;
  documentId?: string;
}) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const result = scanTextForRisks(input.text);
  const summary = getRiskSummary(result);

  // Save scan results as fix_suggestions if there are flags
  if (result.flagged_phrases.length > 0) {
    // Find or get the first checklist_result for this product
    const { data: checklistResult } = await supabase
      .from("checklist_results")
      .select("id")
      .eq("product_id", input.productId)
      .limit(1)
      .single();

    if (checklistResult) {
      const suggestions = result.safer_alternatives.map((alt, idx) => ({
        checklist_result_id: checklistResult.id,
        item_id: `scan-${idx}`,
        original_text: alt.original,
        suggested_text: alt.suggested,
        reasoning: alt.reason,
        status: "pending",
        source: "rule",
      }));

      // Upsert: delete old scan suggestions, insert new
      await supabase
        .from("fix_suggestions")
        .delete()
        .eq("checklist_result_id", checklistResult.id)
        .like("item_id", "scan-%");

      if (suggestions.length > 0) {
        await supabase.from("fix_suggestions").insert(suggestions);
      }
    }
  }

  await logAudit({
    workspace_id: input.workspaceId,
    user_id: user.id,
    action: "create",
    entity_type: "checklist",
    entity_id: input.productId,
    metadata: {
      action_detail: "risk_scan",
      flags: summary.total_flags,
      risk_level: result.risk_level,
      score: result.overall_score,
    },
  });

  return { success: true, result, summary };
}

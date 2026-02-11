"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import type { ChecklistResultItem, RiskLevel } from "@/types";

interface SaveChecklistInput {
  checklistResultId: string;
  productId: string;
  workspaceId: string;
  results: ChecklistResultItem[];
  templateItems: Array<{ id: string; severity: RiskLevel }>;
}

export async function saveChecklistResults(input: SaveChecklistInput) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { checklistResultId, productId, workspaceId, results, templateItems } = input;

  // Calculate risk score
  const severityWeights = { high: 3, medium: 2, low: 1 };
  let totalWeight = 0;
  let passedWeight = 0;
  let highRisk = 0;
  let mediumRisk = 0;
  let lowRisk = 0;

  for (const result of results) {
    if (result.status === "na" || result.status === "pending") continue;

    const templateItem = templateItems.find((t) => t.id === result.item_id);
    const severity = templateItem?.severity ?? "low";
    const weight = severityWeights[severity];

    totalWeight += weight;

    if (result.status === "pass") {
      passedWeight += weight;
    } else if (result.status === "fail") {
      if (severity === "high") highRisk++;
      else if (severity === "medium") mediumRisk++;
      else lowRisk++;
    }
  }

  const riskScore = totalWeight > 0 ? Math.round((passedWeight / totalWeight) * 100) : null;
  const isCompleted = results.every((r) => r.status !== "pending");

  const { error } = await supabase
    .from("checklist_results")
    .update({
      results,
      risk_score: riskScore,
      high_risk_count: highRisk,
      medium_risk_count: mediumRisk,
      low_risk_count: lowRisk,
      completed_by: isCompleted ? user.id : null,
      completed_at: isCompleted ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", checklistResultId);

  if (error) return { error: error.message };

  // Update product status based on all checklists
  await updateProductStatus(supabase, productId);

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "update",
    entity_type: "checklist",
    entity_id: checklistResultId,
    metadata: { risk_score: riskScore, high_risk: highRisk, medium_risk: mediumRisk, low_risk: lowRisk },
  });

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}`);
  return { success: true, riskScore };
}

export async function updateChecklistItem(
  checklistResultId: string,
  itemId: string,
  status: string,
  note: string,
  workspaceId: string,
  productId: string,
) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Fetch current results
  const { data: current, error: fetchError } = await supabase
    .from("checklist_results")
    .select("results")
    .eq("id", checklistResultId)
    .single();

  if (fetchError || !current) return { error: fetchError?.message ?? "Not found" };

  const results = (current.results as ChecklistResultItem[]).map((r) =>
    r.item_id === itemId ? { ...r, status: status as ChecklistResultItem["status"], note } : r,
  );

  const { error } = await supabase
    .from("checklist_results")
    .update({ results, updated_at: new Date().toISOString() })
    .eq("id", checklistResultId);

  if (error) return { error: error.message };

  await updateProductStatus(supabase, productId);

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}`);
  return { success: true };
}

async function updateProductStatus(supabase: any, productId: string) {
  const { data: allResults } = await supabase
    .from("checklist_results")
    .select("risk_score, high_risk_count, results")
    .eq("product_id", productId);

  if (!allResults || allResults.length === 0) return;

  const hasHighRisk = allResults.some((r: any) => r.high_risk_count > 0);
  const allCompleted = allResults.every((r: any) =>
    (r.results as any[]).every((item: any) => item.status !== "pending"),
  );
  const allScored = allResults.every((r: any) => r.risk_score !== null);

  let status = "draft";
  if (allCompleted && allScored) {
    status = hasHighRisk ? "flagged" : "compliant";
  } else if (allResults.some((r: any) => r.risk_score !== null)) {
    status = "in_review";
  }

  await supabase
    .from("products")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", productId);
}

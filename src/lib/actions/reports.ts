"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function generateReport(productId: string, workspaceId: string) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Get product
  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .single();

  if (!product) return { error: "Product not found" };

  // Get all checklist results with templates
  const { data: checklists } = await supabase
    .from("checklist_results")
    .select("*, template:checklist_templates(id, name, risk_type, channel, items)")
    .eq("product_id", productId);

  // Get fix suggestions
  const checklistIds = (checklists ?? []).map((c: any) => c.id);
  let suggestions: any[] = [];
  if (checklistIds.length > 0) {
    const { data } = await supabase
      .from("fix_suggestions")
      .select("*")
      .in("checklist_result_id", checklistIds);
    suggestions = data ?? [];
  }

  // Get documents
  const { data: documents } = await supabase
    .from("documents")
    .select("id, doc_type, file_name, created_at")
    .eq("product_id", productId);

  // Build report data
  const reportData = {
    product: {
      name: product.name,
      sku: product.sku,
      category: product.category,
      target_channels: product.target_channels,
      status: product.status,
    },
    checklists: (checklists ?? []).map((cl: any) => ({
      template_name: cl.template?.name,
      risk_type: cl.template?.risk_type,
      channel: cl.template?.channel,
      risk_score: cl.risk_score,
      high_risk_count: cl.high_risk_count,
      medium_risk_count: cl.medium_risk_count,
      low_risk_count: cl.low_risk_count,
      results: cl.results,
      template_items: cl.template?.items,
    })),
    suggestions: suggestions.map((s: any) => ({
      original_text: s.original_text,
      suggested_text: s.suggested_text,
      reasoning: s.reasoning,
    })),
    documents: documents ?? [],
    generated_at: new Date().toISOString(),
  };

  // Check if report already exists
  const { data: existing } = await supabase
    .from("reports")
    .select("id")
    .eq("product_id", productId)
    .limit(1)
    .single();

  let report;
  if (existing) {
    const { data, error } = await supabase
      .from("reports")
      .update({
        title: `${product.name} — Compliance Report`,
        report_data: reportData,
        generated_by: user.id,
      })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) return { error: error.message };
    report = data;
  } else {
    const { data, error } = await supabase
      .from("reports")
      .insert({
        product_id: productId,
        title: `${product.name} — Compliance Report`,
        report_data: reportData,
        generated_by: user.id,
        is_public: false,
      })
      .select()
      .single();
    if (error) return { error: error.message };
    report = data;
  }

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "create",
    entity_type: "report",
    entity_id: report.id,
    metadata: { product_name: product.name },
  });

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}/report`);
  return { success: true, report };
}

export async function toggleReportPublic(reportId: string, isPublic: boolean, workspaceId: string) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("reports")
    .update({ is_public: isPublic })
    .eq("id", reportId);

  if (error) return { error: error.message };

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "update",
    entity_type: "report",
    entity_id: reportId,
    metadata: { is_public: isPublic },
  });

  return { success: true };
}

export async function getReportByShareToken(token: string) {
  const supabase = createServerSupabaseClient();

  const { data } = await supabase
    .from("reports")
    .select("*")
    .eq("share_token", token)
    .eq("is_public", true)
    .single();

  return data;
}

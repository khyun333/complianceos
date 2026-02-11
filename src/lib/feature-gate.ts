import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPlan, type PlanId } from "@/lib/stripe";

export interface FeatureAccess {
  plan: PlanId;
  canShare: boolean;
  canExportPdf: boolean;
  canInviteMembers: boolean;
  canViewAuditLog: boolean;
  productLimit: number;
  memberLimit: number;
  isOverProductLimit: boolean;
}

export async function checkFeatureAccess(workspaceId: string): Promise<FeatureAccess> {
  const supabase = createServerSupabaseClient();

  // Get subscription
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("workspace_id", workspaceId)
    .single();

  const planId = (subscription?.status === "active" ? subscription?.plan : "free") as PlanId;
  const plan = getPlan(planId);

  // Get current product count
  const { count: productCount } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  return {
    plan: planId,
    canShare: plan.limits.shareLinks,
    canExportPdf: plan.limits.pdfExport,
    canInviteMembers: plan.limits.members > 1,
    canViewAuditLog: plan.limits.auditLog,
    productLimit: plan.limits.products,
    memberLimit: plan.limits.members,
    isOverProductLimit: (productCount ?? 0) >= plan.limits.products,
  };
}

// Client-side check (for UI gating without server call)
export function canAccessFeature(plan: string, feature: "share" | "pdf" | "invite" | "audit"): boolean {
  const config = getPlan(plan);
  switch (feature) {
    case "share": return config.limits.shareLinks;
    case "pdf": return config.limits.pdfExport;
    case "invite": return config.limits.members > 1;
    case "audit": return config.limits.auditLog;
    default: return false;
  }
}

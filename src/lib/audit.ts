import { createAdminClient } from "@/lib/supabase/server";

interface AuditLogParams {
  workspace_id: string;
  user_id: string;
  action: "create" | "update" | "delete" | "upload" | "download" | "share";
  entity_type: "workspace" | "product" | "document" | "checklist" | "report" | "subscription";
  entity_id?: string;
  metadata?: Record<string, unknown>;
}

export async function logAudit(params: AuditLogParams) {
  try {
    const supabase = createAdminClient();
    await supabase.from("audit_logs").insert({
      workspace_id: params.workspace_id,
      user_id: params.user_id,
      action: params.action,
      entity_type: params.entity_type,
      entity_id: params.entity_id ?? null,
      metadata: params.metadata ?? null,
    });
  } catch (error) {
    console.error("[AUDIT] Failed to log:", error);
  }
}

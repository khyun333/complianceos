import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { documentId, workspaceId, productId } = await request.json();

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (error) {
    return NextResponse.json({ error: error.message });
  }

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "delete",
    entity_type: "document",
    entity_id: documentId,
  });

  return NextResponse.json({ success: true });
}

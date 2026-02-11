import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { NextResponse } from "next/server";
import type { DocType } from "@/types";

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File;
  const productId = formData.get("productId") as string;
  const workspaceId = formData.get("workspaceId") as string;
  const docType = (formData.get("docType") as DocType) || "other";

  if (!file || file.size === 0) {
    return NextResponse.json({ error: "파일을 선택해 주세요." });
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "파일 크기는 10MB 이하여야 합니다." });
  }

  // Upload to Storage
  const fileExt = file.name.split(".").pop();
  const filePath = `${workspaceId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, file, { contentType: file.type });

  if (uploadError) {
    return NextResponse.json({ error: `업로드 실패: ${uploadError.message}` });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("documents").getPublicUrl(filePath);

  // Version tracking
  const { data: existing } = await supabase
    .from("documents")
    .select("version")
    .eq("product_id", productId)
    .eq("doc_type", docType)
    .order("version", { ascending: false })
    .limit(1);

  const nextVersion = existing && existing.length > 0 ? existing[0].version + 1 : 1;

  let extractedText: string | null = null;
  if (file.type === "text/plain") {
    extractedText = await file.text();
  }

  const { data: doc, error: dbError } = await supabase
    .from("documents")
    .insert({
      product_id: productId,
      doc_type: docType,
      file_name: file.name,
      file_url: publicUrl,
      file_size_bytes: file.size,
      mime_type: file.type,
      extracted_text: extractedText,
      version: nextVersion,
      uploaded_by: user.id,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message });
  }

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "upload",
    entity_type: "document",
    entity_id: doc.id,
    metadata: { file_name: file.name, doc_type: docType, version: nextVersion },
  });

  return NextResponse.json({ success: true, document: doc });
}

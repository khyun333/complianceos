"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function uploadDocument(formData: FormData) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const productId = formData.get("productId") as string;
  const workspaceId = formData.get("workspaceId") as string;
  const docType = formData.get("docType") as string;
  const file = formData.get("file") as File;

  if (!file || file.size === 0) return { error: "No file provided" };
  if (file.size > 10 * 1024 * 1024) return { error: "파일 크기는 10MB 이하여야 합니다" };

  // Upload to Supabase Storage
  const fileExt = file.name.split(".").pop();
  const filePath = `${workspaceId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) return { error: uploadError.message };

  // Get public URL
  const { data: urlData } = supabase.storage
    .from("documents")
    .getPublicUrl(filePath);

  // Save metadata
  const { data: doc, error: dbError } = await supabase
    .from("documents")
    .insert({
      product_id: productId,
      doc_type: docType as any,
      file_name: file.name,
      file_url: urlData.publicUrl,
      file_size_bytes: file.size,
      mime_type: file.type,
      uploaded_by: user.id,
      version: 1,
    })
    .select()
    .single();

  if (dbError) return { error: dbError.message };

  // If text file, extract content
  if (file.type === "text/plain") {
    const text = await file.text();
    await supabase
      .from("documents")
      .update({ extracted_text: text })
      .eq("id", doc.id);
  }

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "upload",
    entity_type: "document",
    entity_id: doc.id,
    metadata: { file_name: file.name, doc_type: docType, size: file.size },
  });

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}`);
  return { success: true, document: doc };
}

export async function deleteDocument(
  documentId: string,
  productId: string,
  workspaceId: string,
) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Get file path for storage deletion
  const { data: doc } = await supabase
    .from("documents")
    .select("file_url")
    .eq("id", documentId)
    .single();

  // Delete from DB (cascade will handle related data)
  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (error) return { error: error.message };

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "delete",
    entity_type: "document",
    entity_id: documentId,
  });

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}`);
  return { success: true };
}

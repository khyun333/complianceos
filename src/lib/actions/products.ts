"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createProduct(formData: FormData) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId") as string;
  const name = formData.get("name") as string;
  const sku = (formData.get("sku") as string) || null;
  const category = (formData.get("category") as string) || null;
  const channelsRaw = formData.get("channels") as string;
  const targetChannels = channelsRaw ? channelsRaw.split(",").map((c) => c.trim()).filter(Boolean) : [];

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      workspace_id: workspaceId,
      name,
      sku,
      category,
      target_channels: targetChannels,
      status: "draft",
      created_by: user.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  // Auto-create checklist instances from default templates
  const { data: templates } = await supabase
    .from("checklist_templates")
    .select("id, items")
    .eq("is_default", true);

  if (templates && templates.length > 0) {
    const instances = templates.map((t: any) => ({
      product_id: product.id,
      template_id: t.id,
      results: (t.items as any[]).map((item: any) => ({
        item_id: item.id,
        status: "pending",
        note: "",
      })),
      risk_score: null,
      high_risk_count: 0,
      medium_risk_count: 0,
      low_risk_count: 0,
    }));

    await supabase.from("checklist_results").insert(instances);
  }

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "create",
    entity_type: "product",
    entity_id: product.id,
    metadata: { name, sku, category },
  });

  revalidatePath(`/workspaces/${workspaceId}/products`);
  redirect(`/workspaces/${workspaceId}/products/${product.id}`);
}

export async function updateProduct(formData: FormData) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const productId = formData.get("productId") as string;
  const workspaceId = formData.get("workspaceId") as string;

  const { error } = await supabase
    .from("products")
    .update({
      name: formData.get("name") as string,
      sku: (formData.get("sku") as string) || null,
      category: (formData.get("category") as string) || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId);

  if (error) return { error: error.message };

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "update",
    entity_type: "product",
    entity_id: productId,
  });

  revalidatePath(`/workspaces/${workspaceId}/products/${productId}`);
  return { success: true };
}

export async function deleteProduct(productId: string, workspaceId: string) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("products").delete().eq("id", productId);
  if (error) return { error: error.message };

  await logAudit({
    workspace_id: workspaceId,
    user_id: user.id,
    action: "delete",
    entity_type: "product",
    entity_id: productId,
  });

  revalidatePath(`/workspaces/${workspaceId}/products`);
  redirect(`/workspaces/${workspaceId}/products`);
}

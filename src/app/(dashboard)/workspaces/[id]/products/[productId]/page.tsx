import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "./client";

interface Props {
  params: { id: string; productId: string };
}

export default async function ProductDetailPage({ params }: Props) {
  const supabase = createServerSupabaseClient();

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", params.productId)
    .eq("workspace_id", params.id)
    .single();

  if (!product) notFound();

  const { data: checklists } = await supabase
    .from("checklist_results")
    .select("id, risk_score, high_risk_count, medium_risk_count, low_risk_count, results, created_at, template:checklist_templates(id, name, risk_type, channel)")
    .eq("product_id", params.productId)
    .order("created_at", { ascending: true });

  const { data: documents } = await supabase
    .from("documents")
    .select("id, doc_type, file_name, file_url, file_size_bytes, mime_type, created_at")
    .eq("product_id", params.productId)
    .order("created_at", { ascending: false });

  return (
    <ProductDetailClient
      product={product}
      checklists={checklists ?? []}
      documents={documents ?? []}
      workspaceId={params.id}
    />
  );
}

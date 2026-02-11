import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ChecklistClient } from "./client";

interface Props {
  params: { id: string; productId: string };
  searchParams: { t?: string };
}

export default async function ChecklistPage({ params, searchParams }: Props) {
  const supabase = createServerSupabaseClient();

  // Get all checklist results for this product with template data
  const { data: checklists } = await supabase
    .from("checklist_results")
    .select("*, template:checklist_templates(*)")
    .eq("product_id", params.productId)
    .order("created_at", { ascending: true });

  if (!checklists || checklists.length === 0) notFound();

  // Select active checklist (from query param or first)
  const activeId = searchParams.t || checklists[0].id;

  return (
    <ChecklistClient
      checklists={checklists}
      activeId={activeId}
      workspaceId={params.id}
      productId={params.productId}
    />
  );
}

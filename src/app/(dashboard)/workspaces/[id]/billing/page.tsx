import { createServerSupabaseClient } from "@/lib/supabase/server";
import { BillingClient } from "./client";

interface Props {
  params: { id: string };
  searchParams: { success?: string; canceled?: string };
}

export default async function BillingPage({ params, searchParams }: Props) {
  const supabase = createServerSupabaseClient();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("workspace_id", params.id)
    .single();

  const { count: productCount } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", params.id);

  const { count: memberCount } = await supabase
    .from("workspace_members")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", params.id);

  return (
    <BillingClient
      subscription={subscription}
      workspaceId={params.id}
      productCount={productCount ?? 0}
      memberCount={memberCount ?? 0}
      success={searchParams.success === "true"}
      canceled={searchParams.canceled === "true"}
    />
  );
}

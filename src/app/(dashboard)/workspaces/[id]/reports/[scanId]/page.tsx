// src/app/(dashboard)/workspaces/[id]/reports/[scanId]/page.tsx
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ReportClient } from "./client";

interface Props {
  params: { id: string; scanId: string };
  searchParams: { success?: string; canceled?: string };
}

export default async function ReportPage({ params, searchParams }: Props) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) notFound();

  // Fetch scan
  const { data: scan } = await supabase
    .from("scans")
    .select("*")
    .eq("id", params.scanId)
    .eq("workspace_id", params.id)
    .single();

  if (!scan) notFound();

  // Check subscription
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("workspace_id", params.id)
    .single();

  const isPro =
    sub?.status === "active" && (sub?.plan === "pro" || sub?.plan === "team");

  // Check if unlocked via one-time purchase (in case webhook just processed)
  let isUnlocked = scan.is_full_report_unlocked;
  if (!isUnlocked) {
    const { data: unlock } = await supabase
      .from("scan_unlocks")
      .select("status")
      .eq("scan_id", params.scanId)
      .eq("status", "paid")
      .maybeSingle();

    if (unlock) {
      isUnlocked = true;
    }
  }

  return (
    <ReportClient
      scan={scan}
      workspaceId={params.id}
      scanId={params.scanId}
      isPro={isPro}
      isUnlocked={isUnlocked || isPro}
      success={searchParams.success === "1"}
      canceled={searchParams.canceled === "1"}
    />
  );
}

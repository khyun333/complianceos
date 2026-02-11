// src/app/api/scan/route.ts
import { NextResponse } from "next/server";
import { createServerSupabaseClient, createAdminClient } from "@/lib/supabase/server";
import { scanTextForRisks } from "@/lib/risk-engine";
import { generateFullReport } from "@/lib/rewrite-engine";
import crypto from "crypto";

const FREE_FLAG_PREVIEW = 3;
const FREE_ALT_PREVIEW = 3;
const FREE_MONTHLY_SCAN_LIMIT = 10;

// ============================================
// POST: Run scan and return teaser or full report
// ============================================
export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const admin = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const body = await request.json();
  const inputText = (body.inputText as string)?.trim();
  const workspaceId = body.workspaceId as string;

  if (!inputText || inputText.length < 5) {
    return NextResponse.json({ error: "Text too short (min 5 chars)" }, { status: 400 });
  }

  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId required" }, { status: 400 });
  }

  // Verify workspace membership
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Not a workspace member" }, { status: 403 });
  }

  // Check subscription plan
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("workspace_id", workspaceId)
    .single();

  const isPro =
    sub?.status === "active" && (sub?.plan === "pro" || sub?.plan === "team");

  // ── Monthly free quota enforcement ──
  if (!isPro) {
    const { data: monthlyCount } = await admin.rpc("get_monthly_scan_count", {
      p_workspace_id: workspaceId,
    });

    const used = typeof monthlyCount === "number" ? monthlyCount : 0;

    if (used >= FREE_MONTHLY_SCAN_LIMIT) {
      return NextResponse.json(
        {
          error: "monthly_limit_reached",
          message: `무료 플랜은 월 ${FREE_MONTHLY_SCAN_LIMIT}회까지 스캔할 수 있습니다. Pro로 업그레이드하면 무제한으로 사용 가능합니다.`,
          scansUsed: used,
          limit: FREE_MONTHLY_SCAN_LIMIT,
        },
        { status: 429 },
      );
    }
  }

  // Run risk engine
  const result = scanTextForRisks(inputText);
  const inputHash = crypto
    .createHash("sha256")
    .update(inputText)
    .digest("hex")
    .slice(0, 32);

  // Determine if full report should be generated
  let rewrites = null;
  let platformGuidance = null;
  let isFullUnlocked = false;
  let unlockedVia: string | null = null;

  if (isPro) {
    const fullReport = generateFullReport(inputText, result.flagged_phrases);
    rewrites = fullReport.rewrites;
    platformGuidance = fullReport.platformGuidance;
    isFullUnlocked = true;
    unlockedVia = "pro";
  }

  // Save scan to DB
  const { data: scan, error: insertError } = await admin
    .from("scans")
    .insert({
      workspace_id: workspaceId,
      user_id: user.id,
      created_by: user.id,
      input_text: inputText,
      input_text_hash: inputHash,
      score: result.overall_score,
      risk_level: result.risk_level,
      flags_json: result.flagged_phrases,
      alternatives_json: result.safer_alternatives,
      rewrites: rewrites,
      platform_guidance: platformGuidance,
      is_full_report_unlocked: isFullUnlocked,
      unlocked_via: unlockedVia,
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("Failed to save scan:", insertError.message);
    // Still return results even if save fails
  }

  // Return full report for Pro users
  if (isPro) {
    return NextResponse.json({
      scanId: scan?.id ?? null,
      score: result.overall_score,
      riskLevel: result.risk_level,
      flags: result.flagged_phrases,
      alternatives: result.safer_alternatives,
      rewrites,
      platformGuidance,
      fullReport: true,
      isPro: true,
    });
  }

  // Free user: teaser only
  return NextResponse.json({
    scanId: scan?.id ?? null,
    score: result.overall_score,
    riskLevel: result.risk_level,
    flags: result.flagged_phrases.slice(0, FREE_FLAG_PREVIEW),
    totalFlags: result.flagged_phrases.length,
    alternatives: result.safer_alternatives.slice(0, FREE_ALT_PREVIEW),
    totalAlternatives: result.safer_alternatives.length,
    fullReport: false,
    isPro: false,
    paywall: {
      hiddenFlags: Math.max(0, result.flagged_phrases.length - FREE_FLAG_PREVIEW),
      hiddenAlts: Math.max(0, result.safer_alternatives.length - FREE_ALT_PREVIEW),
      hasRewrites: result.flagged_phrases.length > 0,
      hasPlatformGuidance: true,
    },
  });
}

// ============================================
// GET: Scan history for workspace
// ============================================
export async function GET(request: Request) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const url = new URL(request.url);
  const workspaceId = url.searchParams.get("workspaceId");
  const scanId = url.searchParams.get("scanId");
  const limit = parseInt(url.searchParams.get("limit") ?? "20", 10);

  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId required" }, { status: 400 });
  }

  // Single scan fetch
  if (scanId) {
    const { data: scan } = await supabase
      .from("scans")
      .select("*")
      .eq("id", scanId)
      .eq("workspace_id", workspaceId)
      .single();

    if (!scan) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    // Check if unlocked via one-time purchase
    if (!scan.is_full_report_unlocked) {
      const { data: unlock } = await supabase
        .from("scan_unlocks")
        .select("status")
        .eq("scan_id", scanId)
        .eq("status", "paid")
        .single();

      if (unlock) {
        // Generate full report if not yet generated
        const fullReport = generateFullReport(
          scan.input_text,
          scan.flags_json as any[],
        );
        // Update DB
        await supabase
          .from("scans")
          .update({
            is_full_report_unlocked: true,
            unlocked_via: "one_time",
            rewrites: fullReport.rewrites,
            platform_guidance: fullReport.platformGuidance,
          })
          .eq("id", scanId);

        return NextResponse.json({
          ...scan,
          is_full_report_unlocked: true,
          unlocked_via: "one_time",
          rewrites: fullReport.rewrites,
          platform_guidance: fullReport.platformGuidance,
          fullReport: true,
        });
      }
    }

    // Return scan (full or teaser based on unlock status)
    if (scan.is_full_report_unlocked) {
      return NextResponse.json({ ...scan, fullReport: true });
    }

    // Teaser for locked scan
    const flags = scan.flags_json as any[];
    const alts = scan.alternatives_json as any[];
    return NextResponse.json({
      id: scan.id,
      score: scan.score,
      risk_level: scan.risk_level,
      flags: flags.slice(0, FREE_FLAG_PREVIEW),
      totalFlags: flags.length,
      alternatives: alts.slice(0, FREE_ALT_PREVIEW),
      totalAlternatives: alts.length,
      fullReport: false,
      created_at: scan.created_at,
    });
  }

  // List scans
  const { data: scans } = await supabase
    .from("scans")
    .select("id, score, risk_level, is_full_report_unlocked, unlocked_via, input_text, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(Math.min(limit, 50));

  return NextResponse.json({
    scans: (scans ?? []).map((s: any) => ({
      id: s.id,
      score: s.score,
      riskLevel: s.risk_level,
      unlocked: s.is_full_report_unlocked,
      unlockedVia: s.unlocked_via,
      preview: s.input_text?.slice(0, 60) + (s.input_text?.length > 60 ? "..." : ""),
      createdAt: s.created_at,
    })),
  });
}

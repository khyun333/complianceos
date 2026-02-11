// src/app/api/onboarding/ensure/route.ts
import { NextResponse } from "next/server";
import { createServerSupabaseClient, createAdminClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = createServerSupabaseClient();
  const admin = createAdminClient();

  // Get current user from session cookies
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Step 0: Ensure profile exists ──
  // The DB trigger should create this, but if migrations are partial it may be missing.
  // Workspace FK references profiles(id), so this MUST exist first.
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .single();

  if (!profile) {
    const { error: profileErr } = await admin.from("profiles").upsert(
      {
        id: user.id,
        full_name:
          user.user_metadata?.full_name || user.email || "User",
      },
      { onConflict: "id" },
    );
    if (profileErr) {
      console.error("Failed to create profile:", profileErr.message);
      return NextResponse.json(
        { error: "Failed to create profile: " + profileErr.message },
        { status: 500 },
      );
    }
  }

  // ── Step 1: Find or create workspace ──
  // Check via workspace_members (respects RLS via admin)
  const { data: memberships } = await admin
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);

  let workspaceId: string;

  if (memberships && memberships.length > 0) {
    workspaceId = memberships[0].workspace_id;
  } else {
    // Create workspace (admin client bypasses RLS)
    const slug =
      "ws-" +
      user.id.slice(0, 8) +
      "-" +
      Math.random().toString(36).slice(2, 6);

    const { data: workspace, error: wsError } = await admin
      .from("workspaces")
      .insert({
        name: user.user_metadata?.full_name
          ? `${user.user_metadata.full_name}의 워크스페이스`
          : "My Workspace",
        slug,
        industry: "k-beauty",
        created_by: user.id,
      })
      .select("id")
      .single();

    if (wsError || !workspace) {
      console.error("Failed to create workspace:", wsError?.message);
      return NextResponse.json(
        { error: "Failed to create workspace: " + (wsError?.message || "unknown") },
        { status: 500 },
      );
    }

    workspaceId = workspace.id;

    // Add user as owner member
    const { error: memberErr } = await admin.from("workspace_members").insert({
      workspace_id: workspaceId,
      user_id: user.id,
      role: "owner",
    });

    if (memberErr) {
      console.error("Failed to add workspace member:", memberErr.message);
      // Non-fatal: workspace exists, membership might already exist
    }
  }

  // ── Step 2: Ensure subscription row exists ──
  // Use upsert with ignoreDuplicates so existing Pro subscriptions aren't overwritten
  await admin.from("subscriptions").upsert(
    {
      workspace_id: workspaceId,
      plan: "free",
      status: "active",
    },
    { onConflict: "workspace_id", ignoreDuplicates: true },
  );

  // Fetch the actual current subscription (may be pro if already paid)
  const { data: sub } = await admin
    .from("subscriptions")
    .select("plan, status, stripe_subscription_id")
    .eq("workspace_id", workspaceId)
    .single();

  return NextResponse.json({
    workspaceId,
    plan: sub?.plan ?? "free",
    status: sub?.status ?? "active",
    hasStripe: !!sub?.stripe_subscription_id,
  });
}

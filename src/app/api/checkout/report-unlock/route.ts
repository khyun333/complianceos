// src/app/api/checkout/report-unlock/route.ts
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createServerSupabaseClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const admin = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workspaceId, scanId } = await request.json();

  if (!workspaceId || !scanId) {
    return NextResponse.json(
      { error: "workspaceId and scanId required" },
      { status: 400 },
    );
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

  // Verify scan exists in this workspace
  const { data: scan } = await supabase
    .from("scans")
    .select("id, is_full_report_unlocked")
    .eq("id", scanId)
    .eq("workspace_id", workspaceId)
    .single();

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  if (scan.is_full_report_unlocked) {
    return NextResponse.json(
      { error: "Report already unlocked", alreadyUnlocked: true },
      { status: 400 },
    );
  }

  // ── Idempotent scan_unlocks upsert ──
  // Check for existing pending or paid row
  const { data: existing } = await supabase
    .from("scan_unlocks")
    .select("id, status, stripe_checkout_session_id")
    .eq("scan_id", scanId)
    .in("status", ["pending", "paid"])
    .maybeSingle();

  if (existing?.status === "paid") {
    return NextResponse.json(
      { error: "Report already unlocked", alreadyUnlocked: true },
      { status: 400 },
    );
  }

  // Get price ID from env
  const priceId = process.env.STRIPE_PRICE_REPORT_UNLOCK;
  if (!priceId) {
    return NextResponse.json(
      { error: "STRIPE_PRICE_REPORT_UNLOCK not configured" },
      { status: 500 },
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // Create Stripe Checkout (mode=payment, $29)
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: user.email!,
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: {
      type: "report_unlock",
      workspace_id: workspaceId,
      scan_id: scanId,
      user_id: user.id,
    },
    success_url: `${baseUrl}/workspaces/${workspaceId}/reports/${scanId}?success=1`,
    cancel_url: `${baseUrl}/workspaces/${workspaceId}/reports/${scanId}?canceled=1`,
  });

  // Upsert pending row in scan_unlocks
  if (existing) {
    // Update existing pending row with new session id
    await admin
      .from("scan_unlocks")
      .update({
        stripe_checkout_session_id: session.id,
      })
      .eq("id", existing.id);
  } else {
    // Insert new pending row
    await admin.from("scan_unlocks").insert({
      workspace_id: workspaceId,
      scan_id: scanId,
      created_by: user.id,
      stripe_checkout_session_id: session.id,
      status: "pending",
    });
  }

  return NextResponse.json({ url: session.url });
}

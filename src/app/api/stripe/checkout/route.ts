// src/app/api/stripe/checkout/route.ts
import { NextResponse } from "next/server";
import { stripe, PLANS, type PlanId } from "@/lib/stripe";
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

  const body = await request.json();
  const planId = body.planId as PlanId;
  const workspaceId = body.workspaceId as string;

  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId required" }, { status: 400 });
  }

  const plan = PLANS[planId];
  if (!plan || !plan.stripePriceId) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  // Verify membership
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 });
  }

  // UPSERT subscription row (guarantee it exists before Stripe call)
  await admin.from("subscriptions").upsert(
    {
      workspace_id: workspaceId,
      plan: "free",
      status: "active",
    },
    { onConflict: "workspace_id", ignoreDuplicates: true },
  );

  // Fetch existing stripe_customer_id
  const { data: existingSub } = await admin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", workspaceId)
    .single();

  let customerId = existingSub?.stripe_customer_id;

  // Create or reuse Stripe customer
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email!,
      metadata: {
        user_id: user.id,
        workspace_id: workspaceId,
      },
    });
    customerId = customer.id;

    await admin
      .from("subscriptions")
      .update({ stripe_customer_id: customerId })
      .eq("workspace_id", workspaceId);
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    metadata: {
      workspace_id: workspaceId,
      plan: planId,
      user_id: user.id,
    },
    success_url: `${baseUrl}/workspaces/${workspaceId}/billing?success=true`,
    cancel_url: `${baseUrl}/workspaces/${workspaceId}/billing?canceled=true`,
  });

  return NextResponse.json({ url: session.url });
}

// src/app/api/webhooks/stripe/route.ts
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { generateFullReport } from "@/lib/rewrite-engine";
import type Stripe from "stripe";

// Disable body parsing — Stripe requires raw body for signature verification
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature")!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createAdminClient(); // Bypasses RLS

  switch (event.type) {
    // ── CHECKOUT COMPLETED ──
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const metaType = session.metadata?.type;

      // ── Report unlock (one-time payment) ──
      if (metaType === "report_unlock") {
        const scanId = session.metadata?.scan_id;
        const workspaceId = session.metadata?.workspace_id;

        if (!scanId || !workspaceId) {
          console.error("report_unlock: missing scan_id or workspace_id");
          break;
        }

        // Idempotent: check if already paid
        const { data: existingUnlock } = await supabase
          .from("scan_unlocks")
          .select("status")
          .eq("stripe_checkout_session_id", session.id)
          .single();

        if (existingUnlock?.status === "paid") {
          console.log(`🔓 Report already unlocked (noop): scan=${scanId}`);
          break;
        }

        // Mark scan_unlocks as paid
        await supabase
          .from("scan_unlocks")
          .update({
            status: "paid",
            stripe_payment_intent_id: session.payment_intent as string,
          })
          .eq("stripe_checkout_session_id", session.id);

        // Fetch scan to generate full report data
        const { data: scanRow } = await supabase
          .from("scans")
          .select("input_text, flags_json, is_full_report_unlocked")
          .eq("id", scanId)
          .single();

        if (scanRow && !scanRow.is_full_report_unlocked) {
          // Generate rewrites + platform guidance
          const report = generateFullReport(
            scanRow.input_text,
            scanRow.flags_json as any[],
          );

          await supabase
            .from("scans")
            .update({
              is_full_report_unlocked: true,
              unlocked_via: "one_time",
              rewrites: report.rewrites,
              platform_guidance: report.platformGuidance,
            })
            .eq("id", scanId);
        }

        console.log(`🔓 Report unlocked: scan=${scanId} workspace=${workspaceId}`);
        break;
      }

      // ── Pro/Team subscription checkout ──
      const subWorkspaceId = session.metadata?.workspace_id;
      const plan = session.metadata?.plan || "pro";

      if (!subWorkspaceId) {
        console.error("checkout.session.completed: no workspace_id in metadata");
        break;
      }

      const { error } = await supabase.from("subscriptions").upsert(
        {
          workspace_id: subWorkspaceId,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: session.subscription as string,
          plan,
          status: "active",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "workspace_id" },
      );

      if (error) {
        console.error("Failed to upsert subscription:", error.message);
      }

      console.log(`✅ Subscription activated: workspace=${subWorkspaceId} plan=${plan}`);
      break;
    }

    // ── SUBSCRIPTION UPDATED (upgrade/downgrade/renewal) ──
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      // Determine plan from price
      const priceId = subscription.items.data[0]?.price?.id;
      let plan = "pro";
      if (priceId === process.env.STRIPE_TEAM_PRICE_ID) plan = "team";

      const status = ["active", "trialing"].includes(subscription.status)
        ? "active"
        : subscription.status === "past_due"
          ? "past_due"
          : "canceled";

      const { error } = await supabase
        .from("subscriptions")
        .update({
          plan,
          status,
          stripe_subscription_id: subscription.id,
          current_period_start: new Date(
            subscription.current_period_start * 1000,
          ).toISOString(),
          current_period_end: new Date(
            subscription.current_period_end * 1000,
          ).toISOString(),
          cancel_at_period_end: subscription.cancel_at_period_end,
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_customer_id", customerId);

      if (error) {
        console.error("Failed to update subscription:", error.message);
      }

      console.log(`🔄 Subscription updated: customer=${customerId} plan=${plan} status=${status}`);
      break;
    }

    // ── SUBSCRIPTION DELETED (canceled + expired) ──
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      await supabase
        .from("subscriptions")
        .update({
          plan: "free",
          status: "active",
          stripe_subscription_id: null,
          cancel_at_period_end: false,
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_customer_id", customerId);

      console.log(`❌ Subscription deleted: customer=${customerId} → free`);
      break;
    }

    // ── PAYMENT FAILED ──
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;

      await supabase
        .from("subscriptions")
        .update({
          status: "past_due",
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_customer_id", customerId);

      console.log(`⚠️ Payment failed: customer=${customerId}`);
      break;
    }

    default:
      console.log(`Unhandled webhook event: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}

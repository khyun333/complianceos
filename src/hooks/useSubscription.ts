// src/hooks/useSubscription.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

interface SubState {
  workspaceId: string | null;
  plan: "free" | "pro" | "team";
  status: "active" | "inactive" | "past_due" | "canceled";
  hasStripe: boolean;
  loading: boolean;
  error: string | null;
}

export function useSubscription(user: User | null) {
  const [state, setState] = useState<SubState>({
    workspaceId: null,
    plan: "free",
    status: "active",
    hasStripe: false,
    loading: true,
    error: null,
  });

  const supabase = createClient();

  // On user session → ensure workspace+subscription exist, then fetch
  useEffect(() => {
    if (!user) {
      setState((s) => ({ ...s, loading: false, workspaceId: null }));
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        // 1. Call ensure endpoint (idempotent — creates workspace+sub if missing)
        const res = await fetch("/api/onboarding/ensure", { method: "POST" });
        if (!res.ok) {
          const err = await res.json();
          if (!cancelled)
            setState((s) => ({
              ...s,
              loading: false,
              error: err.error || "Onboarding failed",
            }));
          return;
        }

        const data = await res.json();

        // 2. Fetch full subscription from DB (most up-to-date)
        const { data: sub } = await supabase
          .from("subscriptions")
          .select("plan, status, stripe_subscription_id, cancel_at_period_end, current_period_end")
          .eq("workspace_id", data.workspaceId)
          .single();

        if (!cancelled) {
          setState({
            workspaceId: data.workspaceId,
            plan: (sub?.plan as SubState["plan"]) ?? "free",
            status: (sub?.status as SubState["status"]) ?? "active",
            hasStripe: !!sub?.stripe_subscription_id,
            loading: false,
            error: null,
          });
        }
      } catch (err: any) {
        if (!cancelled)
          setState((s) => ({
            ...s,
            loading: false,
            error: err.message,
          }));
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Computed gates
  const isActive = state.status === "active";
  const isPro = isActive && (state.plan === "pro" || state.plan === "team");
  const isTeam = isActive && state.plan === "team";

  // Refresh subscription (e.g., after checkout return)
  const refresh = useCallback(async () => {
    if (!state.workspaceId) return;
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("plan, status, stripe_subscription_id")
      .eq("workspace_id", state.workspaceId)
      .single();

    if (sub) {
      setState((s) => ({
        ...s,
        plan: sub.plan as SubState["plan"],
        status: sub.status as SubState["status"],
        hasStripe: !!sub.stripe_subscription_id,
      }));
    }
  }, [state.workspaceId]);

  // Start Stripe Checkout
  const startCheckout = useCallback(
    async (planId: "pro" | "team") => {
      if (!state.workspaceId) return { error: "No workspace" };
      try {
        const res = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId: state.workspaceId,
            planId,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return { error: null };
        }
        return { error: data.error || "Checkout failed" };
      } catch (err: any) {
        return { error: err.message };
      }
    },
    [state.workspaceId],
  );

  // Open Stripe Customer Portal
  const openPortal = useCallback(async () => {
    if (!state.workspaceId) return;
    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: state.workspaceId }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (err) { console.error("portal redirect failed", err); }
  }, [state.workspaceId]);

  return {
    workspaceId: state.workspaceId,
    plan: state.plan,
    isPro,
    isTeam,
    isActive,
    hasStripe: state.hasStripe,
    loading: state.loading,
    error: state.error,
    refresh,
    startCheckout,
    openPortal,
  };
}

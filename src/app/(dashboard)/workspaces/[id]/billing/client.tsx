"use client";

import { useState, useEffect } from "react";
import { PLANS, type PlanId } from "@/lib/stripe";
import { cn, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface Props {
  subscription: any;
  workspaceId: string;
  productCount: number;
  memberCount: number;
  success: boolean;
  canceled: boolean;
}

export function BillingClient({ subscription, workspaceId, productCount, memberCount, success, canceled }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentPlan = (subscription?.plan ?? "free") as PlanId;
  const hasStripe = !!subscription?.stripe_subscription_id;

  // Auto-refresh after successful checkout (webhook may take a few seconds)
  useEffect(() => {
    if (!success) return;
    if (currentPlan !== "free") return; // Already updated

    // Poll for up to 15 seconds (webhook usually arrives in 2-5s)
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (attempts > 5) {
        clearInterval(interval);
        return;
      }
      window.location.reload();
    }, 3000);

    return () => clearInterval(interval);
  }, [success, currentPlan]);

  async function handleRefresh() {
    setRefreshing(true);
    window.location.reload();
  }

  async function handleCheckout(planId: PlanId) {
    setLoading(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, planId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(null);
  }

  async function handlePortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(null);
  }

  const planEntries = Object.values(PLANS);

  return (
    <div>
      <h1 className="mb-2 text-xl font-bold text-slate-900">결제 & 요금제</h1>
      <p className="mb-6 text-sm text-slate-500">현재 플랜을 관리하고 업그레이드하세요</p>

      {/* Success/Cancel banners */}
      {success && (
        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="text-sm font-medium text-green-800">✅ 결제가 완료되었습니다! 플랜이 업그레이드되었습니다.</p>
        </div>
      )}
      {canceled && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">결제가 취소되었습니다. 언제든 다시 시도할 수 있습니다.</p>
        </div>
      )}

      {/* Current plan summary */}
      <div className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-900">현재 플랜</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">플랜</p>
            <p className="mt-0.5 text-lg font-bold text-brand-600">{PLANS[currentPlan].name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">월 요금</p>
            <p className="mt-0.5 text-lg font-bold text-slate-900">${PLANS[currentPlan].price}/월</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">등록 제품</p>
            <p className="mt-0.5 text-lg font-bold text-slate-900">
              {productCount}/{PLANS[currentPlan].limits.products === 999 ? "∞" : PLANS[currentPlan].limits.products}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">팀 멤버</p>
            <p className="mt-0.5 text-lg font-bold text-slate-900">
              {memberCount}/{PLANS[currentPlan].limits.members}
            </p>
          </div>
        </div>

        {subscription?.current_period_end && (
          <p className="mt-4 text-xs text-slate-500">
            다음 결제일: {formatDate(subscription.current_period_end)}
          </p>
        )}

        {hasStripe && (
          <Button variant="outline" size="sm" className="mt-4" onClick={handlePortal} loading={loading === "portal"}>
            구독 관리 (Stripe Portal)
          </Button>
        )}

        <Button variant="ghost" size="sm" className="mt-4 ml-2" onClick={handleRefresh} loading={refreshing}>
          🔄 상태 새로고침
        </Button>
      </div>

      {/* Plan cards */}
      <h2 className="mb-4 text-base font-semibold text-slate-900">요금제 비교</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {planEntries.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isUpgrade = plan.price > PLANS[currentPlan].price;
          const isDowngrade = plan.price < PLANS[currentPlan].price && plan.id !== "free";

          return (
            <div
              key={plan.id}
              className={cn(
                "rounded-xl border p-6",
                isCurrent
                  ? "border-brand-300 bg-brand-50 ring-1 ring-brand-300"
                  : "border-slate-200 bg-white",
              )}
            >
              {isCurrent && (
                <div className="mb-3 inline-block rounded-full bg-brand-600 px-3 py-0.5 text-xs font-medium text-white">
                  현재 플랜
                </div>
              )}
              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
              <div className="my-3">
                <span className="text-3xl font-bold text-slate-900">${plan.price}</span>
                {plan.price > 0 && <span className="text-sm text-slate-500">/월</span>}
              </div>

              <ul className="mb-6 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="rounded-lg bg-slate-100 py-2.5 text-center text-sm font-medium text-slate-500">
                  현재 사용 중
                </div>
              ) : isUpgrade ? (
                <Button
                  className="w-full"
                  onClick={() => handleCheckout(plan.id)}
                  loading={loading === plan.id}
                >
                  {plan.name}으로 업그레이드
                </Button>
              ) : plan.id === "free" ? (
                <div className="rounded-lg bg-slate-50 py-2.5 text-center text-sm text-slate-400">
                  기본 플랜
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handlePortal}
                  loading={loading === "portal"}
                >
                  플랜 변경
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Pro Benefits (visible for free users) */}
      {currentPlan === "free" && (
        <div className="mb-8 rounded-xl border border-brand-200 bg-brand-50 p-6">
          <h2 className="mb-3 text-base font-semibold text-brand-900">⚡ Pro로 업그레이드하면</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: "🔍", title: "무제한 리스크 스캔", desc: "팀 전체가 제한 없이 사용" },
              { icon: "✏️", title: "컴플라이언스 리라이트", desc: "3가지 변형 (안전/균형/공격적)" },
              { icon: "📦", title: "플랫폼별 가이드", desc: "Amazon · TikTok · Meta 맞춤" },
              { icon: "📄", title: "PDF 리포트 다운로드", desc: "고객/팀 공유용 전문 리포트" },
              { icon: "📋", title: "스캔 히스토리", desc: "모든 스캔 기록 + 검색" },
              { icon: "🚀", title: "Launch Workflow", desc: "미국 진출 체크리스트 자동화" },
            ].map((b) => (
              <div key={b.title} className="flex items-start gap-2">
                <span className="text-lg">{b.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{b.title}</p>
                  <p className="text-xs text-slate-500">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <Button className="mt-4" onClick={() => handleCheckout("pro")} loading={loading === "pro"}>
            Pro 업그레이드 →
          </Button>
        </div>
      )}

      {/* FAQ */}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-900">자주 묻는 질문</h2>
        <div className="space-y-4 text-sm">
          <div>
            <p className="font-medium text-slate-900">결제는 어떻게 하나요?</p>
            <p className="mt-1 text-slate-500">Stripe를 통해 안전하게 결제됩니다. 신용카드/체크카드를 사용할 수 있습니다.</p>
          </div>
          <div>
            <p className="font-medium text-slate-900">언제든 취소할 수 있나요?</p>
            <p className="mt-1 text-slate-500">네, 언제든 취소 가능합니다. 취소 후 현재 결제 기간 끝까지 사용할 수 있습니다.</p>
          </div>
          <div>
            <p className="font-medium text-slate-900">다운그레이드하면 데이터는?</p>
            <p className="mt-1 text-slate-500">데이터는 삭제되지 않습니다. 다만 무료 플랜의 제한이 적용됩니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

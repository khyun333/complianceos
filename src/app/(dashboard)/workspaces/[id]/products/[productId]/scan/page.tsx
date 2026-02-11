// src/app/(dashboard)/workspaces/[id]/products/[productId]/scan/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { scanTextForRisks } from "@/lib/risk-engine";
import { RiskGauge } from "@/components/checklist/risk-gauge";
import {
  FlaggedTextDisplay,
  FlagSummary,
  AlternativesPanel,
} from "@/components/checklist/flagged-text";
import { Button } from "@/components/ui/button";
import type { RiskScanResult } from "@/types";
import { createClient } from "@/lib/supabase/client";

export default function RiskScanPage() {
  const params = useParams();
  const router = useRouter();
  const workspaceId = params.id as string;
  const productId = params.productId as string;

  const [text, setText] = useState("");
  const [result, setResult] = useState<RiskScanResult | null>(null);
  const [scanned, setScanned] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [planLoading, setPlanLoading] = useState(true);
  const [scanError, setScanError] = useState<string | null>(null);
  const [hiddenFlags, setHiddenFlags] = useState(0);
  const [hiddenAlts, setHiddenAlts] = useState(0);
  const [scanId, setScanId] = useState<string | null>(null);
  const [upgradeLoading, setUpgradeLoading] = useState(false);

  // Check plan on mount
  useEffect(() => {
    async function checkPlan() {
      const supabase = createClient();
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("plan, status")
        .eq("workspace_id", workspaceId)
        .single();

      const active = sub?.status === "active";
      setIsPro(active && (sub?.plan === "pro" || sub?.plan === "team"));
      setPlanLoading(false);
    }
    checkPlan();
  }, [workspaceId]);

  async function handleScan() {
    if (!text.trim()) return;
    setScanning(true);
    setScanError(null);

    try {
      // Call server API (saves to DB + enforces limits)
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, workspaceId }),
      });

      if (res.status === 429) {
        const data = await res.json();
        setScanError(data.message || "일일 스캔 한도 초과");
        setScanning(false);
        return;
      }

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        setScanError("스캔 중 오류가 발생했습니다.");
        setScanning(false);
        return;
      }

      const data = await res.json();
      setScanId(data.scanId);

      // Also run client-side scan for full display (Pro only)
      const clientResult = scanTextForRisks(text);

      if (data.fullReport) {
        // Pro: show everything
        setResult(clientResult);
        setHiddenFlags(0);
        setHiddenAlts(0);
      } else {
        // Free: limit display
        setResult({
          ...clientResult,
          flagged_phrases: clientResult.flagged_phrases.slice(0, 3),
          safer_alternatives: clientResult.safer_alternatives.slice(0, 3),
        });
        setHiddenFlags(data.paywall?.hiddenFlags ?? 0);
        setHiddenAlts(data.paywall?.hiddenAlts ?? 0);
      }

      setScanned(true);
    } catch (err) {
      console.error("scan failed", err);
      setScanError("네트워크 오류. 다시 시도해주세요.");
    }

    setScanning(false);
  }

  function handleClear() {
    setText("");
    setResult(null);
    setScanned(false);
    setScanError(null);
    setHiddenFlags(0);
    setHiddenAlts(0);
    setScanId(null);
  }

  async function handleUpgrade() {
    setUpgradeLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, planId: "pro" }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (err) {
      console.error("upgrade failed", err);
    }
    setUpgradeLoading(false);
  }

  const showPaywall = scanned && !isPro && (hiddenFlags > 0 || hiddenAlts > 0);

  return (
    <div>
      <Link
        href={`/workspaces/${workspaceId}/products/${productId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        제품으로 돌아가기
      </Link>

      <h1 className="mb-2 text-xl font-bold text-slate-900">리스크 스캔</h1>
      <p className="mb-6 text-sm text-slate-500">
        상품 페이지 카피, 마케팅 문구를 붙여넣으면 금지/주의 표현을 자동으로 감지합니다.
      </p>

      {/* Scan error / limit banner */}
      {scanError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{scanError}</p>
          {scanError.includes("한도") && (
            <Button size="sm" className="mt-2" onClick={handleUpgrade} loading={upgradeLoading}>
              Pro 업그레이드로 무제한 스캔 →
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {/* Text input */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              텍스트 입력
            </label>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (scanned) setScanned(false);
              }}
              rows={8}
              placeholder={"예시:\n이 세럼은 아토피 치료에 효과적이며, 100% 주름 제거를 보장합니다.\nThis miracle cream is FDA approved and cures acne overnight."}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-slate-400">{text.length}자</span>
              <div className="flex gap-2">
                {text && (
                  <Button variant="ghost" size="sm" onClick={handleClear}>
                    초기화
                  </Button>
                )}
                <Button size="sm" onClick={handleScan} disabled={!text.trim()} loading={scanning}>
                  🔍 스캔하기
                </Button>
              </div>
            </div>
          </div>

          {/* Results */}
          {scanned && result && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">스캔 결과</h2>
                <FlagSummary flaggedPhrases={result.flagged_phrases} />
              </div>

              {/* Highlighted text */}
              <FlaggedTextDisplay
                text={text}
                flaggedPhrases={result.flagged_phrases}
              />

              {/* Flagged phrases */}
              {result.flagged_phrases.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-5 py-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      🚩 감지된 위험 표현 ({result.flagged_phrases.length}{hiddenFlags > 0 ? ` + ${hiddenFlags}개 더` : ""})
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {result.flagged_phrases.map((flag, i) => (
                      <div key={i} className="flex items-center justify-between px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex rounded px-1.5 py-0.5 text-xs font-bold ${
                            flag.severity === "high" ? "bg-red-100 text-red-700" :
                            flag.severity === "medium" ? "bg-amber-100 text-amber-700" :
                            "bg-yellow-100 text-yellow-700"
                          }`}>
                            {flag.severity.toUpperCase()}
                          </span>
                          <span className="text-sm font-medium text-slate-900">
                            &quot;{flag.phrase}&quot;
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">{flag.category}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Safer alternatives (visible portion) */}
              <AlternativesPanel alternatives={result.safer_alternatives} />

              {/* ========= PAYWALL ========= */}
              {showPaywall && (
                <div className="relative">
                  {/* Blurred overlay hint */}
                  <div className="rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-6">
                    {/* Blurred preview of hidden content */}
                    <div className="pointer-events-none select-none blur-sm opacity-40">
                      <div className="mb-3 flex items-center gap-3">
                        <span className="inline-flex rounded bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">HIGH</span>
                        <span className="text-sm text-slate-700">&quot;숨겨진 위험 표현&quot;</span>
                      </div>
                      <div className="mb-3 flex items-center gap-3">
                        <span className="inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-700">MEDIUM</span>
                        <span className="text-sm text-slate-700">&quot;플랫폼별 가이드라인 위반&quot;</span>
                      </div>
                      <div className="mb-2 text-sm text-slate-500">→ Amazon 리스팅 정책 위반 가능성</div>
                      <div className="mb-2 text-sm text-slate-500">→ TikTok Shop 광고 심사 반려 위험</div>
                    </div>

                    {/* Unlock CTA */}
                    <div className="relative -mt-4 flex flex-col items-center gap-3 rounded-xl border border-brand-200 bg-white p-6 shadow-md">
                      <div className="text-3xl">🔒</div>
                      <h3 className="text-base font-bold text-slate-900">
                        전체 리포트 보기
                      </h3>
                      <p className="text-center text-sm text-slate-500">
                        남은 {hiddenFlags}개 위험 표현 + {hiddenAlts}개 대체 문구
                        <br />
                        + 플랫폼별 가이드 (Amazon/TikTok)
                        <br />
                        + PDF 리포트 다운로드 + 저장/공유
                      </p>
                      <div className="flex w-full flex-col gap-2">
                        <Button className="w-full" onClick={handleUpgrade} loading={upgradeLoading}>
                          ⚡ Pro 업그레이드 — $99/월 (무제한 스캔)
                        </Button>
                        <button
                          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-brand-400 hover:bg-brand-50"
                          onClick={() => {
                            // TODO: single report checkout ($19)
                            alert("단건 결제 기능은 곧 제공됩니다. Pro 구독을 추천드립니다!");
                          }}
                        >
                          📄 이 리포트만 열기 — $19
                        </button>
                      </div>
                      <p className="text-xs text-slate-400">
                        7일 환불 보장 · 언제든 취소 가능
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Pro: Full report actions */}
              {scanned && isPro && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled>
                    📄 PDF 다운로드 (준비 중)
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    🔗 공유 링크
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    💾 결과 저장
                  </Button>
                </div>
              )}

              {/* Disclaimer */}
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs text-amber-700">
                  ⚠️ 이 스캔 결과는 룰 기반 자동 검사이며, 법률 자문이 아닙니다.
                  실제 규정 준수 여부는 전문가와 확인하시기 바랍니다.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Score sidebar */}
        <div>
          {scanned && result && (
            <div className="sticky top-6 space-y-4 animate-fade-in">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-4 text-center text-sm font-semibold text-slate-900">
                  리스크 레벨
                </h3>
                <div className="flex justify-center">
                  <RiskGauge score={result.overall_score} />
                </div>
                <div className="mt-4 space-y-2 text-xs text-slate-500">
                  <div className="flex justify-between">
                    <span>총 플래그</span>
                    <span className="font-bold text-slate-900">
                      {result.flagged_phrases.length}{hiddenFlags > 0 ? ` (+${hiddenFlags})` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>High Risk</span>
                    <span className="font-bold text-red-600">
                      {result.flagged_phrases.filter((f) => f.severity === "high").length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medium</span>
                    <span className="font-bold text-amber-600">
                      {result.flagged_phrases.filter((f) => f.severity === "medium").length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>수정 제안</span>
                    <span className="font-bold text-slate-900">
                      {result.safer_alternatives.length}{hiddenAlts > 0 ? ` (+${hiddenAlts})` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Plan badge */}
              <div className={`rounded-xl border p-4 text-center ${isPro ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-white"}`}>
                <p className="text-xs font-bold text-slate-500">현재 플랜</p>
                <p className={`text-lg font-bold ${isPro ? "text-brand-600" : "text-slate-400"}`}>
                  {isPro ? "Pro ⚡" : "Free"}
                </p>
                {!isPro && (
                  <Button size="sm" className="mt-2 w-full" onClick={handleUpgrade} loading={upgradeLoading}>
                    Pro로 업그레이드
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

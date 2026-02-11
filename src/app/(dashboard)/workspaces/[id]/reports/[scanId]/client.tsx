"use client";
// src/app/(dashboard)/workspaces/[id]/reports/[scanId]/client.tsx

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RiskGauge } from "@/components/checklist/risk-gauge";

interface Props {
  scan: any;
  workspaceId: string;
  scanId: string;
  isPro: boolean;
  isUnlocked: boolean;
  success: boolean;
  canceled: boolean;
}

export function ReportClient({
  scan,
  workspaceId,
  scanId,
  isPro,
  isUnlocked: initialUnlocked,
  success,
  canceled,
}: Props) {
  const [isUnlocked, setIsUnlocked] = useState(initialUnlocked);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeRewrite, setActiveRewrite] = useState<
    "conservative" | "balanced" | "aggressive"
  >("balanced");
  const [copied, setCopied] = useState(false);

  const score = scan.score ?? 0;
  const riskLevel = scan.risk_level ?? "medium";
  const flags = (scan.flags_json ?? []) as any[];
  const alternatives = (scan.alternatives_json ?? []) as any[];
  const rewrites = scan.rewrites as {
    conservative: string;
    balanced: string;
    aggressive: string;
  } | null;
  const platformGuidance = (scan.platform_guidance ?? []) as any[];
  const inputText = scan.input_text ?? "";

  // Auto-poll when returning from successful checkout
  useEffect(() => {
    if (!success || isUnlocked) return;

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (attempts > 6) {
        clearInterval(interval);
        return;
      }
      // Reload page to get fresh data from server
      window.location.reload();
    }, 2500);

    return () => clearInterval(interval);
  }, [success, isUnlocked]);

  async function handleUnlock() {
    setUnlockLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/report-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, scanId }),
      });
      const data = await res.json();
      if (data.alreadyUnlocked) {
        setIsUnlocked(true);
        window.location.reload();
      } else if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "결제 페이지를 열 수 없습니다. 다시 시도해주세요.");
      }
    } catch (err) {
      console.error("report unlock failed", err);
      setError("결제 처리 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
    setUnlockLoading(false);
  }

  async function handleUpgrade() {
    setUpgradeLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, planId: "pro" }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "업그레이드 페이지를 열 수 없습니다.");
      }
    } catch (err) {
      console.error("upgrade checkout failed", err);
      setError("업그레이드 처리 중 오류가 발생했습니다.");
    }
    setUpgradeLoading(false);
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handlePdfExport() {
    // Use client-side PDF export
    import("@/lib/pdf-export").then(({ exportToPdf }) => {
      exportToPdf("full-report", `ComplianceOS-Report-${scanId.slice(0, 8)}`);
    });
  }

  function handleHtmlExport() {
    import("@/lib/pdf-export").then(({ exportToHtml }) => {
      exportToHtml("full-report", `ComplianceOS-Report-${scanId.slice(0, 8)}`);
    });
  }

  const sevColor = (s: string) =>
    s === "high"
      ? "bg-red-100 text-red-700"
      : s === "medium"
        ? "bg-amber-100 text-amber-700"
        : "bg-green-100 text-green-700";

  const createdAt = new Date(scan.created_at).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="mx-auto max-w-4xl">
      {/* Back link */}
      <Link
        href={`/workspaces/${workspaceId}/scan`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 스캔으로 돌아가기
      </Link>

      {/* Banners */}
      {success && isUnlocked && (
        <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="text-sm font-medium text-green-800">
            ✅ 결제 완료! 전체 리포트가 열렸습니다.
          </p>
        </div>
      )}
      {success && !isUnlocked && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">
            ⏳ 결제 처리 중입니다. 잠시만 기다려주세요... (자동 새로고침됩니다)
          </p>
        </div>
      )}
      {canceled && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">
            결제가 취소되었습니다. 언제든 다시 시도할 수 있습니다.
          </p>
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">리스크 스캔 리포트</h1>
          <p className="text-sm text-slate-500">{createdAt}</p>
        </div>
        <div className="flex items-center gap-2">
          {isUnlocked ? (
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
              🔓 전체 리포트
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
              🔒 요약만
            </span>
          )}
          {isPro && (
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
              Pro
            </span>
          )}
        </div>
      </div>

      {/* Score card */}
      <div className="mb-6 grid gap-4 sm:grid-cols-[180px_1fr]">
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5">
          <RiskGauge score={score} />
          <p className="mt-2 text-xs text-slate-500">리스크 점수</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-2 flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${sevColor(riskLevel)}`}
            >
              {riskLevel.toUpperCase()}
            </span>
            <span className="text-sm text-slate-600">
              {flags.length}개 위험 표현 감지
            </span>
          </div>
          <p className="text-xs text-slate-400 line-clamp-2">
            {inputText.slice(0, 120)}
            {inputText.length > 120 ? "..." : ""}
          </p>
        </div>
      </div>

      {/* ═══════ LOCKED VIEW: Summary + Buy ═══════ */}
      {!isUnlocked && (
        <>
          {/* Top 3 flags as teaser */}
          <div className="mb-6 rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-3">
              <h3 className="text-sm font-semibold text-slate-900">
                🚩 주요 위험 표현 (상위 3개)
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {flags.slice(0, 3).map((f: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sevColor(f.severity)}`}
                    >
                      {(f.severity ?? "").toUpperCase()}
                    </span>
                    <span className="text-sm font-medium text-slate-900">
                      &quot;{f.phrase}&quot;
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">{f.category}</span>
                </div>
              ))}
            </div>
            {flags.length > 3 && (
              <div className="border-t border-slate-100 px-5 py-2 text-center">
                <p className="text-xs text-slate-400">
                  +{flags.length - 3}개 더 (잠금 상태)
                </p>
              </div>
            )}
          </div>

          {/* Blurred locked content + CTA */}
          <div className="relative mb-6">
            <div className="pointer-events-none select-none space-y-3 blur-sm opacity-30">
              <div className="rounded-xl border border-slate-200 bg-white p-5 h-32" />
              <div className="rounded-xl border border-slate-200 bg-white p-5 h-24" />
              <div className="rounded-xl border border-slate-200 bg-white p-5 h-20" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full max-w-sm rounded-xl border border-brand-200 bg-white p-6 shadow-lg text-center">
                <div className="text-3xl mb-3">🔒</div>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  전체 리포트 언락
                </h3>
                <p className="text-sm text-slate-500 mb-4">
                  모든 위험 표현 · 컴플라이언스 리라이트 3종 · 플랫폼별 가이드 ·
                  PDF 다운로드
                </p>
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    onClick={handleUnlock}
                    loading={unlockLoading}
                  >
                    📄 이 리포트 열기 — $29
                  </Button>
                  <button
                    onClick={handleUpgrade}
                    disabled={upgradeLoading}
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
                  >
                    {upgradeLoading
                      ? "처리 중..."
                      : "⚡ Pro 업그레이드 — 무제한 리포트"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ═══════ UNLOCKED VIEW: Full Report ═══════ */}
      {isUnlocked && (
        <div id="full-report" className="space-y-6">
          {/* All flags */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-3">
              <h3 className="text-sm font-semibold text-slate-900">
                🚩 전체 위험 표현 ({flags.length})
              </h3>
            </div>
            {flags.length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-slate-400">
                위험 표현이 감지되지 않았습니다 ✅
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {flags.map((f: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sevColor(f.severity)}`}
                      >
                        {(f.severity ?? "").toUpperCase()}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        &quot;{f.phrase}&quot;
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{f.category}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alternatives */}
          {alternatives.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  ✅ 대체 문구 제안 ({alternatives.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {alternatives.map((alt: any, i: number) => (
                  <div key={i} className="px-5 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-red-500 line-through">
                        {alt.original}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-medium text-green-700">
                        {alt.suggested}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{alt.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rewrites (3 variants) */}
          {rewrites && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  ✏️ 컴플라이언스 리라이트
                </h3>
                <div className="flex gap-1">
                  {(
                    ["conservative", "balanced", "aggressive"] as const
                  ).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveRewrite(tab)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        activeRewrite === tab
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {tab === "conservative"
                        ? "🛡️ 안전"
                        : tab === "balanced"
                          ? "⚖️ 균형"
                          : "🚀 공격적"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-5">
                <div className="rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {rewrites[activeRewrite]}
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(rewrites[activeRewrite])}
                  >
                    {copied ? "✓ 복사됨" : "📋 복사"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Platform guidance */}
          {platformGuidance.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  📦 플랫폼별 가이드
                </h3>
              </div>
              <div className="grid gap-4 p-5 md:grid-cols-3">
                {platformGuidance.map((pg: any) => (
                  <div
                    key={pg.platform}
                    className="rounded-lg border border-slate-100 p-4"
                  >
                    <h4 className="mb-2 text-sm font-bold text-slate-900">
                      {pg.icon ?? "📌"} {pg.platform}
                    </h4>
                    {pg.risks?.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-bold uppercase text-red-600 mb-1">
                          위험
                        </p>
                        <ul className="space-y-0.5">
                          {pg.risks.map((r: string, i: number) => (
                            <li key={i} className="text-xs text-slate-600">
                              • {r}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {pg.requirements?.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-bold uppercase text-amber-600 mb-1">
                          필수
                        </p>
                        <ul className="space-y-0.5">
                          {pg.requirements.map((r: string, i: number) => (
                            <li key={i} className="text-xs text-slate-600">
                              • {r}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {pg.tips?.length > 0 && (
                      <div>
                        <p className="text-[10px] font-bold uppercase text-green-600 mb-1">
                          팁
                        </p>
                        <ul className="space-y-0.5">
                          {pg.tips.map((t: string, i: number) => (
                            <li key={i} className="text-xs text-slate-600">
                              • {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Export buttons */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePdfExport}>
              📄 PDF 다운로드
            </Button>
            <Button variant="outline" size="sm" onClick={handleHtmlExport}>
              💾 HTML 다운로드
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy(inputText)}
            >
              📋 원문 복사
            </Button>
          </div>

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
  );
}

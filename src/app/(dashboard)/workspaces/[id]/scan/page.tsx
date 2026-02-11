// src/app/(dashboard)/workspaces/[id]/scan/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RiskGauge } from "@/components/checklist/risk-gauge";
import { createClient } from "@/lib/supabase/client";

// ─── Types ───
interface ScanFlag {
  phrase: string;
  category: string;
  severity: "high" | "medium" | "low";
  position: { start: number; end: number };
}

interface ScanAlt {
  original: string;
  suggested: string;
  reason: string;
}

interface Rewrites {
  conservative: string;
  balanced: string;
  aggressive: string;
}

interface PlatformGuide {
  platform: string;
  icon: string;
  risks: string[];
  requirements: string[];
  tips: string[];
}

interface ScanResult {
  scanId: string | null;
  score: number;
  riskLevel: string;
  flags: ScanFlag[];
  totalFlags?: number;
  alternatives: ScanAlt[];
  totalAlternatives?: number;
  rewrites?: Rewrites;
  platformGuidance?: PlatformGuide[];
  fullReport: boolean;
  isPro?: boolean;
  paywall?: {
    hiddenFlags: number;
    hiddenAlts: number;
    hasRewrites: boolean;
    hasPlatformGuidance: boolean;
  };
}

interface HistoryItem {
  id: string;
  score: number;
  riskLevel: string;
  unlocked: boolean;
  unlockedVia: string | null;
  preview: string;
  createdAt: string;
}

// ─── Component ───
export default function ScanPage() {
  const params = useParams();
  const workspaceId = params.id as string;

  // Plan state
  const [isPro, setIsPro] = useState(false);
  const [planLoaded, setPlanLoaded] = useState(false);

  // Scan input/result
  const [inputText, setInputText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // History
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Rewrite tab
  const [activeRewrite, setActiveRewrite] = useState<"conservative" | "balanced" | "aggressive">("balanced");

  // Unlock loading
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState(false);

  // ─── Check plan ───
  useEffect(() => {
    async function checkPlan() {
      const supabase = createClient();
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("plan, status")
        .eq("workspace_id", workspaceId)
        .single();

      setIsPro(sub?.status === "active" && (sub?.plan === "pro" || sub?.plan === "team"));
      setPlanLoaded(true);
    }
    checkPlan();
  }, [workspaceId]);

  // ─── Load history ───
  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/scan?workspaceId=${workspaceId}&limit=20`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.scans ?? []);
      }
    } catch (err) { console.error("loadHistory failed", err); }
    setHistoryLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // ─── Run scan ───
  async function handleScan() {
    if (!inputText.trim() || inputText.length < 5) return;
    setScanning(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, inputText }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || data.message || "스캔 오류");
        setScanning(false);
        return;
      }

      const data: ScanResult = await res.json();
      setResult(data);
      loadHistory(); // refresh sidebar
    } catch (err) {
      console.error("scan failed", err);
      setError("네트워크 오류");
    }
    setScanning(false);
  }

  // ─── Load existing scan from history ───
  async function loadScan(scanId: string) {
    setScanning(true);
    setError(null);
    try {
      const res = await fetch(`/api/scan?workspaceId=${workspaceId}&scanId=${scanId}`);
      if (res.ok) {
        const data = await res.json();
        // Normalize to ScanResult shape
        setResult({
          scanId: data.id ?? scanId,
          score: data.score ?? data.overall_score,
          riskLevel: data.risk_level ?? data.riskLevel ?? "medium",
          flags: data.flags ?? data.flags_json ?? [],
          totalFlags: data.totalFlags ?? (data.flags_json ?? data.flags ?? []).length,
          alternatives: data.alternatives ?? data.alternatives_json ?? [],
          totalAlternatives: data.totalAlternatives,
          rewrites: data.rewrites,
          platformGuidance: data.platform_guidance ?? data.platformGuidance,
          fullReport: data.fullReport ?? data.is_full_report_unlocked ?? false,
          isPro,
        });
        if (data.input_text) setInputText(data.input_text);
      }
    } catch (err) { console.error("loadScan failed", err); }
    setScanning(false);

  // ─── Unlock single report ───
  async function handleUnlockReport() {
    if (!result?.scanId) return;
    setUnlockLoading(true);
    try {
      const res = await fetch("/api/checkout/report-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, scanId: result.scanId }),
      });
      const data = await res.json();
      if (data.alreadyUnlocked) {
        // Reload scan to get full data
        loadScan(result.scanId);
      } else if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "결제 페이지를 열 수 없습니다.");
      }
    } catch (err) {
      console.error("report unlock failed", err);
      setError("결제 처리 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
    setUnlockLoading(false);
  }

  // ─── Upgrade to Pro ───
    setUpgradeLoading(true);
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

  // ─── Copy rewrite ───
  function handleCopyRewrite(text: string) {
    navigator.clipboard.writeText(text);
  }

  const sevColor = (s: string) =>
    s === "high" ? "bg-red-100 text-red-700" :
    s === "medium" ? "bg-amber-100 text-amber-700" :
    "bg-green-100 text-green-700";

  return (
    <div className="flex gap-6">
      {/* ═══════ Main Content ═══════ */}
      <div className="flex-1 min-w-0">
        <h1 className="mb-1 text-xl font-bold text-slate-900">🔍 리스크 스캔</h1>
        <p className="mb-6 text-sm text-slate-500">
          마케팅 카피를 붙여넣으면 금지/주의 표현을 감지하고 안전한 대체 문구를 제안합니다.
        </p>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {/* ── Input ── */}
        <div className="mb-6">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={6}
            placeholder={"예시:\nThis miracle cream is FDA approved and cures acne overnight.\n이 세럼은 아토피 치료에 효과적이며, 100% 주름 제거를 보장합니다."}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">{inputText.length}자</span>
            <div className="flex gap-2">
              {inputText && (
                <Button variant="ghost" size="sm" onClick={() => { setInputText(""); setResult(null); setError(null); }}>
                  초기화
                </Button>
              )}
              <Button size="sm" onClick={handleScan} disabled={!inputText.trim() || inputText.length < 5} loading={scanning}>
                🔍 스캔하기
              </Button>
            </div>
          </div>
        </div>

        {/* ── Results ── */}
        {result && (
          <div className="space-y-6 animate-fade-in">

            {/* Score + Summary */}
            <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
              <div className="rounded-xl border border-slate-200 bg-white p-5 text-center">
                <RiskGauge score={result.score} />
                <p className="mt-2 text-xs text-slate-500">리스크 점수</p>
              </div>
              <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${sevColor(result.riskLevel)}`}>
                    {result.riskLevel.toUpperCase()}
                  </span>
                  <span className="text-sm text-slate-600">
                    {result.flags.length}개 위험 표현 감지
                    {result.totalFlags && result.totalFlags > result.flags.length && (
                      <span className="text-slate-400"> (총 {result.totalFlags}개)</span>
                    )}
                  </span>
                </div>
                {result.fullReport && (
                  <div className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-500" />
                    전체 리포트 열림 {result.isPro ? "(Pro)" : "(단건 구매)"}
                  </div>
                )}
              </div>
            </div>

            {/* Flags */}
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  🚩 위험 표현 {result.flags.length > 0 ? `(${result.flags.length})` : ""}
                </h3>
              </div>
              {result.flags.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-400">
                  위험 표현이 감지되지 않았습니다 ✅
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {result.flags.map((f, i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sevColor(f.severity)}`}>
                          {f.severity.toUpperCase()}
                        </span>
                        <span className="text-sm font-medium text-slate-900">&quot;{f.phrase}&quot;</span>
                      </div>
                      <span className="text-xs text-slate-500">{f.category}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Safer Alternatives */}
            {result.alternatives.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-3">
                  <h3 className="text-sm font-semibold text-slate-900">✅ 대체 문구 제안</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {result.alternatives.map((alt, i) => (
                    <div key={i} className="px-5 py-3">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-red-500 line-through">{alt.original}</span>
                        <span className="text-slate-400">→</span>
                        <span className="font-medium text-green-700">{alt.suggested}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{alt.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ════════ PAYWALL GATE ════════ */}
            {!result.fullReport && (
              <div className="relative">
                {/* Blurred preview */}
                <div className="pointer-events-none select-none space-y-3 blur-sm opacity-40">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">✏️ 컴플라이언스 리라이트</h3>
                    <div className="space-y-2 text-sm text-slate-600">
                      <p>Conservative: 위험 표현을 완전히 제거한 안전한 버전</p>
                      <p>Balanced: 마케팅 효과와 규정 사이 균형</p>
                      <p>Aggressive: 규정 내 최대한 공격적인 표현</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-sm font-semibold text-slate-900">📦 플랫폼별 가이드</h3>
                    <p className="text-sm text-slate-600">Amazon · TikTok Shop · Meta 맞춤 가이드</p>
                  </div>
                </div>

                {/* CTA overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-full max-w-md rounded-xl border border-brand-200 bg-white p-6 shadow-lg text-center">
                    <div className="text-3xl mb-3">🔒</div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">전체 리포트 보기</h3>
                    <p className="text-sm text-slate-500 mb-4">
                      {result.paywall?.hiddenFlags ? `${result.paywall.hiddenFlags}개 추가 위험 표현 + ` : ""}
                      컴플라이언스 리라이트 3종 + 플랫폼별 가이드 + PDF 다운로드
                    </p>
                    <div className="space-y-2">
                      <Button className="w-full" onClick={handleUpgrade} loading={upgradeLoading}>
                        ⚡ Pro 업그레이드 — 무제한 리포트
                      </Button>
                      <button
                        onClick={handleUnlockReport}
                        disabled={!result.scanId || unlockLoading}
                        className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
                      >
                        {unlockLoading ? "처리 중..." : "📄 이 리포트만 열기 — $19"}
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">7일 환불 보장 · 언제든 취소 가능</p>
                  </div>
                </div>
              </div>
            )}

            {/* ════════ FULL REPORT (unlocked) ════════ */}
            {result.fullReport && (
              <>
                {/* Rewrites */}
                {result.rewrites && (
                  <div className="rounded-xl border border-slate-200 bg-white" id="report-content">
                    <div className="border-b border-slate-100 px-5 py-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">✏️ 컴플라이언스 리라이트</h3>
                      <div className="flex gap-1">
                        {(["conservative", "balanced", "aggressive"] as const).map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveRewrite(tab)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                              activeRewrite === tab
                                ? "bg-brand-600 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {tab === "conservative" ? "🛡️ 안전" : tab === "balanced" ? "⚖️ 균형" : "🚀 공격적"}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                        {result.rewrites[activeRewrite]}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyRewrite(result.rewrites![activeRewrite])}
                        >
                          📋 복사
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => {
                          import("@/lib/pdf-export").then(({ exportToPdf }) => {
                            exportToPdf("report-content", `ComplianceOS-Scan-${result.scanId}`);
                          });
                        }}>
                          📄 PDF 다운로드
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Platform Guidance */}
                {result.platformGuidance && result.platformGuidance.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-5 py-3">
                      <h3 className="text-sm font-semibold text-slate-900">📦 플랫폼별 가이드</h3>
                    </div>
                    <div className="grid gap-4 p-5 md:grid-cols-3">
                      {result.platformGuidance.map((pg) => (
                        <div key={pg.platform} className="rounded-lg border border-slate-100 p-4">
                          <h4 className="mb-2 text-sm font-bold text-slate-900">
                            {pg.icon} {pg.platform}
                          </h4>
                          {pg.risks.length > 0 && (
                            <div className="mb-2">
                              <p className="text-[10px] font-bold text-red-600 uppercase mb-1">위험</p>
                              <ul className="space-y-0.5">
                                {pg.risks.map((r, i) => (
                                  <li key={i} className="text-xs text-slate-600">• {r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {pg.requirements.length > 0 && (
                            <div className="mb-2">
                              <p className="text-[10px] font-bold text-amber-600 uppercase mb-1">필수</p>
                              <ul className="space-y-0.5">
                                {pg.requirements.map((r, i) => (
                                  <li key={i} className="text-xs text-slate-600">• {r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {pg.tips.length > 0 && (
                            <div>
                              <p className="text-[10px] font-bold text-green-600 uppercase mb-1">팁</p>
                              <ul className="space-y-0.5">
                                {pg.tips.map((t, i) => (
                                  <li key={i} className="text-xs text-slate-600">• {t}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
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

      {/* ═══════ Sidebar: History ═══════ */}
      <div className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-6">
          {/* Plan badge */}
          <div className={`mb-4 rounded-xl border p-4 text-center ${isPro ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-white"}`}>
            <p className="text-[10px] font-bold text-slate-500 uppercase">현재 플랜</p>
            <p className={`text-lg font-bold ${isPro ? "text-brand-600" : "text-slate-400"}`}>
              {isPro ? "Pro ⚡" : "Free"}
            </p>
            {!isPro && (
              <Button size="sm" className="mt-2 w-full" onClick={handleUpgrade} loading={upgradeLoading}>
                Pro로 업그레이드
              </Button>
            )}
          </div>

          {/* History */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-semibold text-slate-900">📋 스캔 히스토리</h3>
            </div>
            {historyLoading ? (
              <div className="p-4 text-center text-xs text-slate-400">로딩...</div>
            ) : history.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">스캔 기록이 없습니다</div>
            ) : (
              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => loadScan(h.id)}
                    className="w-full px-4 py-3 text-left transition hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sevColor(h.riskLevel)}`}>
                        {h.score}점
                      </span>
                      {h.unlocked ? (
                        <span className="text-[10px] text-green-600">🔓</span>
                      ) : (
                        <span className="text-[10px] text-slate-400">🔒</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 truncate">{h.preview}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(h.createdAt).toLocaleDateString("ko-KR")}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

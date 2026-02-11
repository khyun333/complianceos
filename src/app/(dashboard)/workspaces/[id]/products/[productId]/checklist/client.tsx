"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { RiskGauge } from "@/components/checklist/risk-gauge";
import { saveChecklistResults } from "@/lib/actions/checklists";
import type { ChecklistResultItem, RiskLevel } from "@/types";

interface Props {
  checklists: any[];
  activeId: string;
  workspaceId: string;
  productId: string;
}

const RISK_TYPE_LABELS: Record<string, string> = {
  label_claim: "라벨/클레임",
  platform_policy: "플랫폼 정책",
  operational: "운영",
};

const STATUS_OPTIONS = [
  { value: "pass", label: "✓ Pass", cls: "bg-green-100 text-green-700 border-green-300" },
  { value: "fail", label: "✗ Fail", cls: "bg-red-100 text-red-700 border-red-300" },
  { value: "na", label: "– N/A", cls: "bg-slate-100 text-slate-500 border-slate-300" },
];

export function ChecklistClient({ checklists, activeId, workspaceId, productId }: Props) {
  const [selectedId, setSelectedId] = useState(activeId);
  const [saving, setSaving] = useState(false);
  const [savedScore, setSavedScore] = useState<number | null>(null);
  const router = useRouter();

  const activeChecklist = checklists.find((c) => c.id === selectedId) ?? checklists[0];
  const template = activeChecklist.template;
  const templateItems = (template?.items ?? []) as Array<{
    id: string;
    question: string;
    description?: string;
    severity: RiskLevel;
    category: string;
  }>;

  const [results, setResults] = useState<ChecklistResultItem[]>(
    activeChecklist.results as ChecklistResultItem[],
  );

  const updateStatus = useCallback(
    (itemId: string, status: string) => {
      setResults((prev) =>
        prev.map((r) => (r.item_id === itemId ? { ...r, status: status as any } : r)),
      );
      setSavedScore(null); // Mark as unsaved
    },
    [],
  );

  const updateNote = useCallback(
    (itemId: string, note: string) => {
      setResults((prev) =>
        prev.map((r) => (r.item_id === itemId ? { ...r, note } : r)),
      );
    },
    [],
  );

  // Calculate live score
  const severityWeights = { high: 3, medium: 2, low: 1 };
  let totalWeight = 0;
  let passedWeight = 0;
  for (const r of results) {
    if (r.status === "na" || r.status === "pending") continue;
    const ti = templateItems.find((t) => t.id === r.item_id);
    const w = severityWeights[ti?.severity ?? "low"];
    totalWeight += w;
    if (r.status === "pass") passedWeight += w;
  }
  const liveScore = totalWeight > 0 ? Math.round((passedWeight / totalWeight) * 100) : 0;
  const answeredCount = results.filter((r) => r.status !== "pending").length;

  async function handleSave() {
    setSaving(true);
    const res = await saveChecklistResults({
      checklistResultId: activeChecklist.id,
      productId,
      workspaceId,
      results,
      templateItems: templateItems.map((t) => ({ id: t.id, severity: t.severity })),
    });

    if (res.success) {
      setSavedScore(res.riskScore ?? null);
    }
    setSaving(false);
    router.refresh();
  }

  function switchChecklist(id: string) {
    setSelectedId(id);
    const cl = checklists.find((c) => c.id === id);
    if (cl) setResults(cl.results as ChecklistResultItem[]);
    setSavedScore(null);
  }

  return (
    <div>
      {/* Back + Title */}
      <Link
        href={`/workspaces/${workspaceId}/products/${productId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        제품으로 돌아가기
      </Link>

      <h1 className="mb-6 text-xl font-bold text-slate-900">체크리스트 점검</h1>

      {/* Checklist tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto">
        {checklists.map((cl: any) => (
          <button
            key={cl.id}
            onClick={() => switchChecklist(cl.id)}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-2 text-sm font-medium transition",
              selectedId === cl.id
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-slate-200 text-slate-600 hover:bg-slate-50",
            )}
          >
            {cl.template?.name?.replace(/\s*\(.*?\)/g, "").slice(0, 30)}
            {cl.risk_score !== null && (
              <span className={cn(
                "ml-2 rounded-full px-1.5 py-0.5 text-xs font-bold",
                cl.risk_score >= 80 ? "bg-green-100 text-green-700" :
                cl.risk_score >= 50 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700",
              )}>
                {cl.risk_score}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
        {/* Checklist items */}
        <div className="space-y-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {answeredCount}/{results.length} 항목 완료 · {RISK_TYPE_LABELS[template?.risk_type] ?? ""}
              {template?.channel ? ` · ${template.channel}` : ""}
            </p>
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "저장 중..." : "저장"}
            </button>
          </div>

          {templateItems.map((item) => {
            const result = results.find((r) => r.item_id === item.id);
            const status = result?.status ?? "pending";

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-xl border bg-white p-4 transition",
                  status === "fail" ? "border-red-200" :
                  status === "pass" ? "border-green-200" :
                  "border-slate-200",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase",
                        item.severity === "high" ? "bg-red-100 text-red-700" :
                        item.severity === "medium" ? "bg-amber-100 text-amber-700" :
                        "bg-slate-100 text-slate-600",
                      )}>
                        {item.severity}
                      </span>
                      <span className="text-xs text-slate-400">{item.category}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-900">{item.question}</p>
                    {item.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
                    )}
                  </div>

                  {/* Status toggles */}
                  <div className="flex shrink-0 gap-1">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => updateStatus(item.id, opt.value)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                          status === opt.value
                            ? opt.cls
                            : "border-slate-200 text-slate-400 hover:bg-slate-50",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Note input for fail items */}
                {status === "fail" && (
                  <input
                    type="text"
                    placeholder="메모 (선택)"
                    value={result?.note ?? ""}
                    onChange={(e) => updateNote(item.id, e.target.value)}
                    className="mt-3 w-full rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-red-300 focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Score sidebar */}
        <div className="space-y-4">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-center text-sm font-semibold text-slate-900">리스크 스코어</h3>
            <div className="flex justify-center">
              <RiskGauge score={answeredCount > 0 ? liveScore : 0} />
            </div>
            <div className="mt-4 space-y-1 text-center text-xs text-slate-500">
              <p>{answeredCount}/{results.length} 항목 평가 완료</p>
              {savedScore !== null && (
                <p className="font-medium text-green-600">✓ 저장됨 ({savedScore}점)</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

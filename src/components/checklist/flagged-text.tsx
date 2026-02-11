"use client";

import { cn } from "@/lib/utils";
import type { FlaggedPhrase, SaferAlternative, RiskLevel } from "@/types";
import { getHighlightedSegments, type TextSegment } from "@/lib/risk-engine";

// ============================================
// Highlighted Text Display
// ============================================
interface FlaggedTextProps {
  text: string;
  flaggedPhrases: FlaggedPhrase[];
  onFlagClick?: (phrase: FlaggedPhrase) => void;
}

export function FlaggedTextDisplay({ text, flaggedPhrases, onFlagClick }: FlaggedTextProps) {
  const segments = getHighlightedSegments(text, flaggedPhrases);

  if (segments.length === 0) {
    return <p className="text-sm text-slate-600 whitespace-pre-wrap">{text}</p>;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
        {segments.map((seg, i) =>
          seg.flagged ? (
            <span
              key={i}
              onClick={() => {
                const phrase = flaggedPhrases.find(
                  (f) => f.phrase === seg.text && f.severity === seg.severity,
                );
                if (phrase && onFlagClick) onFlagClick(phrase);
              }}
              className={cn(
                "cursor-pointer rounded px-0.5 font-medium underline decoration-wavy decoration-1 underline-offset-2 transition",
                seg.severity === "high"
                  ? "bg-red-100 text-red-800 decoration-red-400 hover:bg-red-200"
                  : seg.severity === "medium"
                    ? "bg-amber-100 text-amber-800 decoration-amber-400 hover:bg-amber-200"
                    : "bg-yellow-100 text-yellow-800 decoration-yellow-400 hover:bg-yellow-200",
              )}
              title={`${seg.category} (${seg.severity})`}
            >
              {seg.text}
            </span>
          ) : (
            <span key={i}>{seg.text}</span>
          ),
        )}
      </p>
    </div>
  );
}

// ============================================
// Flag Summary
// ============================================
interface FlagSummaryProps {
  flaggedPhrases: FlaggedPhrase[];
}

export function FlagSummary({ flaggedPhrases }: FlagSummaryProps) {
  const high = flaggedPhrases.filter((f) => f.severity === "high");
  const medium = flaggedPhrases.filter((f) => f.severity === "medium");
  const low = flaggedPhrases.filter((f) => f.severity === "low");

  return (
    <div className="flex gap-3">
      {high.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
          High: {high.length}
        </span>
      )}
      {medium.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Medium: {medium.length}
        </span>
      )}
      {low.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-xs font-medium text-yellow-700">
          <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
          Low: {low.length}
        </span>
      )}
      {flaggedPhrases.length === 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          위험 항목 없음
        </span>
      )}
    </div>
  );
}

// ============================================
// Safer Alternatives Panel
// ============================================
interface AlternativesPanelProps {
  alternatives: SaferAlternative[];
}

export function AlternativesPanel({ alternatives }: AlternativesPanelProps) {
  if (alternatives.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-900">
          ✏️ 수정 권장 문구 ({alternatives.length})
        </h3>
      </div>
      <div className="divide-y divide-slate-100">
        {alternatives.map((alt, i) => (
          <div key={i} className="px-5 py-4">
            <div className="mb-2 flex items-start gap-3">
              <div className="flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700 line-through">
                    {alt.original}
                  </span>
                  <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                  <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-700">
                    {alt.suggested}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500">{alt.reason}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// Category labels
// ============================================
const CATEGORY_LABELS: Record<string, string> = {
  medical_claim: "의료/약품 클레임",
  absolute_claim: "절대적 표현",
  exaggeration: "과장 표현",
  platform_policy: "플랫폼 정책",
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

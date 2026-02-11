"use client";

import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/types";

interface RiskGaugeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function RiskGauge({ score, size = "md", showLabel = true }: RiskGaugeProps) {
  const level: RiskLevel = score >= 80 ? "low" : score >= 50 ? "medium" : "high";

  const sizes = {
    sm: { outer: "h-16 w-16", text: "text-lg", label: "text-[10px]" },
    md: { outer: "h-24 w-24", text: "text-2xl", label: "text-xs" },
    lg: { outer: "h-32 w-32", text: "text-3xl", label: "text-sm" },
  };

  const colors = {
    low: { ring: "text-green-500", bg: "bg-green-50", label: "Low Risk" },
    medium: { ring: "text-amber-500", bg: "bg-amber-50", label: "Medium Risk" },
    high: { ring: "text-red-500", bg: "bg-red-50", label: "High Risk" },
  };

  const s = sizes[size];
  const c = colors[level];

  // SVG circle params
  const radius = size === "sm" ? 26 : size === "md" ? 42 : 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const svgSize = size === "sm" ? 64 : size === "md" ? 96 : 128;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn("relative flex items-center justify-center", s.outer)}>
        <svg
          className="-rotate-90"
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
        >
          {/* Background circle */}
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={size === "sm" ? 4 : 6}
            className="text-slate-100"
          />
          {/* Score arc */}
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={size === "sm" ? 4 : 6}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cn(c.ring, "transition-all duration-700 ease-out")}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className={cn("font-bold", s.text, c.ring)}>{score}</span>
        </div>
      </div>
      {showLabel && (
        <span className={cn("font-medium", s.label, c.ring)}>{c.label}</span>
      )}
    </div>
  );
}

// Compact inline version
export function RiskScoreBadge({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        미평가
      </span>
    );
  }

  const color =
    score >= 80
      ? "bg-green-50 text-green-700 border-green-200"
      : score >= 50
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-red-50 text-red-700 border-red-200";

  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold", color)}>
      {score}점
    </span>
  );
}

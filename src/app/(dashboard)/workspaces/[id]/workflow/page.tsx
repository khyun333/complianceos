// src/app/(dashboard)/workspaces/[id]/workflow/page.tsx
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type WizardStep = 1 | 2 | 3 | 4;
type ItemStatus = "todo" | "in_progress" | "done";

interface CheckItem {
  id: string;
  label: string;
  description: string;
  severity: "high" | "medium" | "low";
  phase: string;
  status: ItemStatus;
}

const CHECKLIST_TEMPLATE: Omit<CheckItem, "status">[] = [
  // Phase 1: 규제 기초
  { id: "fda-reg", label: "FDA 시설 등록 (FFR)", description: "제조시설이 FDA에 등록되어 있는지 확인", severity: "high", phase: "규제 기초" },
  { id: "mocra", label: "MoCRA 등록 확인", description: "Modernization of Cosmetics Regulation Act 요구사항", severity: "high", phase: "규제 기초" },
  { id: "inci", label: "INCI 성분표 검증", description: "미국 INCI 표준에 맞는 성분 표기", severity: "high", phase: "규제 기초" },
  { id: "label", label: "라벨 필수항목 체크", description: "Net weight, 제조사주소, 경고문, 성분순서", severity: "high", phase: "규제 기초" },
  { id: "drug-claim", label: "Drug claim 표현 제거", description: "'치료/완치/항균' 등 의약품 표현 제거", severity: "high", phase: "규제 기초" },
  { id: "us-agent", label: "US Agent 지정", description: "FDA 규정상 미국 내 연락처 필요", severity: "medium", phase: "규제 기초" },
  { id: "insurance", label: "Product Liability 보험", description: "제품 배상 보험 가입 (Amazon 필수)", severity: "high", phase: "규제 기초" },
  // Phase 2: 채널 준비
  { id: "amazon-docs", label: "Amazon 셀러 서류", description: "사업자등록증, 납세번호, 은행계좌", severity: "medium", phase: "채널 준비" },
  { id: "copy-scan", label: "마케팅 카피 리스크 스캔", description: "모든 제품 카피를 Scanner로 검사", severity: "high", phase: "채널 준비" },
  { id: "tiktok", label: "TikTok Shop 정책", description: "Beauty 카테고리 제한사항 확인", severity: "medium", phase: "채널 준비" },
  { id: "ba-content", label: "Before/After 콘텐츠 제거", description: "Amazon/TikTok 뷰티 카테고리 제한", severity: "medium", phase: "채널 준비" },
  { id: "ftc", label: "FTC Endorsement 가이드", description: "리뷰/추천 표현 규정 확인", severity: "medium", phase: "채널 준비" },
  { id: "recall", label: "리콜 플랜 수립", description: "부작용 대응 절차 문서화", severity: "low", phase: "채널 준비" },
  // Phase 3: 런칭 실행
  { id: "final-label", label: "최종 라벨 승인", description: "모든 수정사항 반영 최종 라벨 교정", severity: "high", phase: "런칭 실행" },
  { id: "listing-check", label: "리스팅 컴플라이언스", description: "Restricted Products 정책 최종 확인", severity: "high", phase: "런칭 실행" },
  { id: "ad-scan", label: "광고 소재 최종 스캔", description: "모든 광고 카피/이미지 최종 검사", severity: "medium", phase: "런칭 실행" },
  { id: "cs-process", label: "CS 대응 프로세스", description: "반품/교환/클레임 처리 절차", severity: "low", phase: "런칭 실행" },
  { id: "final-review", label: "전체 체크리스트 리뷰", description: "모든 항목 완료 여부 최종 확인", severity: "high", phase: "런칭 실행" },
];

export default function WorkflowPage() {
  const params = useParams();
  const workspaceId = params.id as string;

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Product info
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("cosmetic");
  const [channels, setChannels] = useState<string[]>(["amazon"]);
  const [ingredients, setIngredients] = useState("");

  // Step 2: Claims/copy
  const [copyText, setCopyText] = useState("");

  // Step 3: Generated checklist
  const [checklist, setChecklist] = useState<CheckItem[]>([]);

  // Generate checklist from template
  function generateChecklist() {
    const items: CheckItem[] = CHECKLIST_TEMPLATE.map((t) => ({
      ...t,
      status: "todo" as ItemStatus,
    }));
    setChecklist(items);
    setStep(3);
  }

  // Toggle item status
  function cycleStatus(id: string) {
    setChecklist((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next: ItemStatus =
          item.status === "todo" ? "in_progress" : item.status === "in_progress" ? "done" : "todo";
        return { ...item, status: next };
      }),
    );
  }

  // Stats
  const totalItems = checklist.length;
  const doneItems = checklist.filter((i) => i.status === "done").length;
  const highIncomplete = checklist.filter(
    (i) => i.severity === "high" && i.status !== "done",
  ).length;

  const phases = ["규제 기초", "채널 준비", "런칭 실행"];

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={`/workspaces/${workspaceId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 대시보드
      </Link>

      <h1 className="mb-1 text-xl font-bold text-slate-900">🚀 Launch Workflow</h1>
      <p className="mb-6 text-sm text-slate-500">
        미국 시장 진출 컴플라이언스를 단계별로 자동화합니다
      </p>

      {/* Progress bar */}
      <div className="mb-8 flex gap-1">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition ${
              s <= step ? "bg-brand-600" : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      {/* ===== STEP 1: Product Info ===== */}
      {step === 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Step 1. 제품 정보
          </h2>
          <div className="space-y-4">
            <Input
              label="제품명"
              value={productName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProductName(e.target.value)}
              placeholder="예: Advanced Snail 96 Mucin Power Essence"
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">카테고리</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="cosmetic">화장품 (Cosmetic)</option>
                <option value="sunscreen">선스크린 (OTC Drug)</option>
                <option value="supplement">건강기능식품 (Supplement)</option>
                <option value="food">식품 (Food/Beverage)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">판매 채널</label>
              <div className="flex flex-wrap gap-2">
                {["amazon", "tiktok", "dtc", "walmart"].map((ch) => (
                  <label
                    key={ch}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      channels.includes(ch)
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={channels.includes(ch)}
                      onChange={() =>
                        setChannels((prev) =>
                          prev.includes(ch)
                            ? prev.filter((c) => c !== ch)
                            : [...prev, ch],
                        )
                      }
                    />
                    {ch === "amazon" ? "Amazon US" : ch === "tiktok" ? "TikTok Shop" : ch === "dtc" ? "DTC" : "Walmart"}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">주요 성분 (선택)</label>
              <textarea
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                rows={3}
                placeholder="예: Snail Secretion Filtrate, Betaine, Sodium Hyaluronate..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setStep(2)} disabled={!productName.trim()}>
                다음 →
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ===== STEP 2: Claims / Copy ===== */}
      {step === 2 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Step 2. 마케팅 카피 & 클레임
          </h2>
          <p className="mb-4 text-sm text-slate-500">
            현재 사용 중인 마케팅 카피를 붙여넣으세요. 리스크 스캔을 자동으로 실행합니다.
          </p>
          <textarea
            value={copyText}
            onChange={(e) => setCopyText(e.target.value)}
            rows={6}
            placeholder={"예시:\n이 세럼은 아토피 치료에 효과적이며, 100% 주름 제거를 보장합니다.\nFDA approved, clinically proven to cure acne."}
            className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(1)}>
              ← 이전
            </Button>
            <Button onClick={generateChecklist}>
              체크리스트 생성 →
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 3: Checklist ===== */}
      {step === 3 && (
        <div>
          {/* Risk gate */}
          <div
            className={`mb-6 flex items-center gap-3 rounded-xl border p-4 ${
              highIncomplete > 0
                ? "border-red-200 bg-red-50"
                : doneItems < totalItems
                  ? "border-amber-200 bg-amber-50"
                  : "border-green-200 bg-green-50"
            }`}
          >
            <span className="text-2xl">
              {highIncomplete > 0 ? "🔴" : doneItems < totalItems ? "🟡" : "🟢"}
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {highIncomplete > 0
                  ? "출시 위험 — 필수 항목 미완료"
                  : doneItems < totalItems
                    ? "주의 — 일부 미완료"
                    : "런칭 준비 완료!"}
              </h3>
              <p className="text-xs text-slate-600">
                {doneItems}/{totalItems} 완료
                {highIncomplete > 0 && ` · High Risk 미완료 ${highIncomplete}개`}
              </p>
            </div>
          </div>

          {/* Product summary */}
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-xs text-slate-500">제품</span>
                <p className="font-semibold text-slate-900">{productName}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">카테고리</span>
                <p className="font-semibold text-slate-900">{category}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">채널</span>
                <p className="font-semibold text-slate-900">{channels.join(", ")}</p>
              </div>
            </div>
          </div>

          {/* Checklist by phase */}
          <div className="grid gap-4 md:grid-cols-3">
            {phases.map((phase, pi) => {
              const phaseItems = checklist.filter((i) => i.phase === phase);
              const phaseDone = phaseItems.filter((i) => i.status === "done").length;

              return (
                <div key={phase} className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          pi === 0 ? "bg-red-100 text-red-700" :
                          pi === 1 ? "bg-amber-100 text-amber-700" :
                          "bg-green-100 text-green-700"
                        }`}
                      >
                        {pi === 0 ? "Day 1–30" : pi === 1 ? "Day 31–60" : "Day 61–90"}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{phase}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {phaseDone}/{phaseItems.length} 완료
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {phaseItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-slate-50"
                        onClick={() => cycleStatus(item.id)}
                      >
                        <div
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition ${
                            item.status === "done"
                              ? "border-green-500 bg-green-500 text-white"
                              : item.status === "in_progress"
                                ? "border-brand-500 bg-brand-50 text-brand-600"
                                : "border-slate-300"
                          }`}
                        >
                          {item.status === "done"
                            ? "✓"
                            : item.status === "in_progress"
                              ? "→"
                              : ""}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              item.status === "done"
                                ? "text-slate-400 line-through"
                                : "text-slate-900"
                            }`}
                          >
                            {item.label}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{item.description}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            item.severity === "high"
                              ? "bg-red-100 text-red-700"
                              : item.severity === "medium"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              ← 이전
            </Button>
            <Button onClick={() => setStep(4)}>
              런칭 패킷 보기 →
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 4: Launch Packet ===== */}
      {step === 4 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            📦 Launch Packet
          </h2>
          <p className="mb-6 text-sm text-slate-500">
            아래 항목이 포함된 런칭 패킷이 생성되었습니다. Pro 구독 시 PDF 다운로드와 팀 공유가 가능합니다.
          </p>

          <div className="space-y-3">
            {[
              { icon: "📋", title: "컴플라이언스 체크리스트", desc: `${doneItems}/${totalItems} 완료`, ready: true },
              { icon: "🔍", title: "리스크 스캔 리포트", desc: copyText ? "카피 스캔 완료" : "카피 미제출", ready: !!copyText },
              { icon: "📝", title: "라벨 가이드라인", desc: "필수 표기 항목 + 금지 표현 리스트", ready: true },
              { icon: "✏️", title: "클레임 리라이트", desc: "안전한 대체 문구 제안", ready: !!copyText },
              { icon: "📊", title: "플랫폼별 정책 가이드", desc: channels.map((c) => c === "amazon" ? "Amazon" : c === "tiktok" ? "TikTok" : c).join(" + "), ready: true },
              { icon: "📅", title: "30/60/90일 타임라인", desc: "런칭 준비 일정표", ready: true },
            ].map((item) => (
              <div
                key={item.title}
                className={`flex items-center justify-between rounded-lg border p-4 ${
                  item.ready ? "border-green-200 bg-green-50" : "border-slate-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                {item.ready ? (
                  <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">준비됨</span>
                ) : (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">미완료</span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-2">
            <Button variant="outline" onClick={() => setStep(3)}>
              ← 체크리스트
            </Button>
            <Button disabled>
              📄 PDF 다운로드 (Pro)
            </Button>
            <Button variant="outline" disabled>
              🔗 팀 공유 (Pro)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// src/app/pricing/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "",
    description: "리스크 파악부터",
    features: [
      "리스크 스캔 3회/일",
      "상위 3개 위험 표현",
      "프로젝트 1개",
      "기본 체크리스트",
    ],
    locked: ["전체 리포트", "PDF 다운로드", "저장/공유", "자동 리라이트"],
    cta: "무료로 시작",
    href: "/signup",
    featured: false,
  },
  {
    name: "Pro",
    price: "$99",
    period: "/월",
    description: "카피 스캔 + 리포트 + 히스토리 + export",
    features: [
      "무제한 리스크 스캔",
      "전체 플래그 + 근거 + 하이라이트",
      "안전 문구 자동 리라이트",
      "플랫폼별 가이드 (Amazon/TikTok)",
      "PDF 리포트 다운로드",
      "저장 + 공유 링크",
      "스캔 히스토리",
      "프로젝트 5개",
    ],
    locked: [],
    cta: "Pro 시작하기",
    href: "/signup",
    featured: true,
  },
  {
    name: "Team",
    price: "$299",
    period: "/월",
    description: "팀 계정 + 승인 워크플로우 + 템플릿",
    features: [
      "Pro 전부 포함",
      "팀 멤버 5명",
      "프로젝트 무제한",
      "Launch Workflow (승인 관리)",
      "템플릿 라이브러리",
      "감사 로그",
      "우선 지원",
    ],
    locked: [],
    cta: "Team 시작하기",
    href: "/signup",
    featured: false,
  },
];

export default function PricingPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    message: "",
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, package: "launch_pack" }),
      });
      setFormSuccess(true);
    } catch (err) { console.error("lead form submit failed", err); }
    setFormLoading(false);
  }

  return (
    <main className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-40 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
              <span className="text-sm font-bold text-white">C</span>
            </div>
            <span className="text-lg font-bold text-slate-900">ComplianceOS</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              로그인
            </Link>
            <Link href="/signup" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              무료로 시작하기
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="border-b border-slate-100 px-6 py-20 text-center">
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900">
          계정 정지 한 번 비용이면, 1년 구독
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-slate-500">
          Amazon 계정 정지 복구 $15K–$80K · FDA Warning Letter $5K–$25K · 광고 반려 $3K–$10K
          <br />
          <strong className="text-slate-900">ComplianceOS로 미리 예방하세요.</strong>
        </p>
      </section>

      {/* Plan cards */}
      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-xl border p-8 ${
                plan.featured
                  ? "border-brand-500 shadow-lg shadow-brand-500/10"
                  : "border-slate-200"
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-0.5 text-xs font-bold text-white">
                  추천
                </div>
              )}
              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-3 flex items-end gap-1">
                <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
                {plan.period && <span className="mb-1 text-sm text-slate-500">{plan.period}</span>}
              </div>
              <p className="mt-2 text-sm text-slate-500">{plan.description}</p>

              <ul className="mt-6 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-0.5 text-green-500">✓</span>{f}
                  </li>
                ))}
                {plan.locked.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-400">
                    <span className="mt-0.5">🔒</span>{f}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-8 block rounded-lg px-4 py-3 text-center text-sm font-bold transition ${
                  plan.featured
                    ? "bg-brand-600 text-white hover:bg-brand-700"
                    : "border border-slate-200 bg-white text-slate-900 hover:border-brand-400"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* One-time report option */}
        <div className="mx-auto mt-8 max-w-5xl rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
          <p className="text-sm text-slate-600">
            구독 없이 <strong>리포트 1건만 열기: $19</strong> · 스캔 결과 페이지에서 바로 구매할 수 있습니다
          </p>
        </div>
      </section>

      {/* Enterprise / Launch Pack */}
      <section className="border-t border-slate-100 bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-slate-900">
            Launch Pack: 전문가와 함께 미국 런칭
          </h2>
          <p className="mb-10 text-center text-sm text-slate-500">
            &quot;미국 런칭 패킷 제작 + 2주 온보딩 + 템플릿 커스터마이즈&quot;
          </p>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "$2,500",
                items: ["1 SKU · 1 채널", "라벨/클레임 전수 검사", "문구 리라이트", "체크리스트 + 리포트"],
              },
              {
                name: "Growth",
                price: "$5,000",
                items: ["3 SKU · 2 채널", "Starter 전부", "Amazon + TikTok 검토", "30/60/90 런칭 플랜", "주 1회 콜"],
              },
              {
                name: "Enterprise",
                price: "$10,000+",
                items: ["SKU 무제한", "전체 포트폴리오 감사", "법무팀 연계", "전담 PM + Slack", "분기별 리뷰"],
              },
            ].map((s) => (
              <div key={s.name} className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{s.name}</h3>
                <p className="mt-1 text-2xl font-bold text-brand-600">{s.price}</p>
                <ul className="mt-4 space-y-1">
                  {s.items.map((i) => (
                    <li key={i} className="text-sm text-slate-600">→ {i}</li>
                  ))}
                </ul>
                <button
                  onClick={() => setFormOpen(true)}
                  className="mt-4 w-full rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-700 transition hover:bg-brand-100"
                >
                  문의하기
                </button>
              </div>
            ))}
          </div>

          {/* Book a call CTA */}
          <div className="mt-10 flex justify-center gap-4">
            <button
              onClick={() => setFormOpen(true)}
              className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              📞 Launch Pack 상담 신청
            </button>
            <Link
              href="/signup"
              className="rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-900 transition hover:border-brand-400"
            >
              먼저 무료 스캔 해보기
            </Link>
          </div>
        </div>
      </section>

      {/* Lead capture modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-8 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {formSuccess ? (
              <div className="text-center">
                <div className="mb-4 text-4xl">✅</div>
                <h3 className="text-lg font-bold text-slate-900">신청이 완료되었습니다!</h3>
                <p className="mt-2 text-sm text-slate-500">
                  24시간 내에 이메일로 연락 드리겠습니다.
                </p>
                <button
                  onClick={() => { setFormOpen(false); setFormSuccess(false); }}
                  className="mt-4 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-bold text-white"
                >
                  닫기
                </button>
              </div>
            ) : (
              <>
                <h3 className="mb-1 text-lg font-bold text-slate-900">
                  Launch Pack 상담 신청
                </h3>
                <p className="mb-6 text-sm text-slate-500">
                  24시간 내 이메일로 연락 드립니다.
                </p>
                <form onSubmit={handleLeadSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">이름 *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                      placeholder="홍길동"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">이메일 *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                      placeholder="name@company.com"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">회사/브랜드명</label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                      placeholder="예: COSRX"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">문의 내용</label>
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      rows={3}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                      placeholder="SKU 수, 희망 런칭 시기 등"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-50"
                  >
                    {formLoading ? "전송 중..." : "상담 신청 →"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-slate-100 px-6 py-4 text-center text-xs text-slate-400">
        ⚠️ ComplianceOS는 법률 자문이 아닙니다. 결과물은 참고 목적이며 법적 효력이 없습니다.
      </div>
    </main>
  );
}

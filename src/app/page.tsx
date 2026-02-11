import Link from "next/link";

// ============================================
// ComplianceOS Landing Page
// B2B SaaS — trust-first, concise, strong copy
// ============================================

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
      {/* ===== NAV ===== */}
      <nav className="sticky top-0 z-40 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
              <span className="text-sm font-bold text-white">C</span>
            </div>
            <span className="text-lg font-bold text-slate-900">
              ComplianceOS
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
            >
              로그인
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
            >
              무료로 시작하기
            </Link>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden px-6 py-24 sm:py-32">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50/50 to-white" />
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-700">
            K-Beauty · Personal Care · US Market Entry
          </div>
          <h1 className="mb-6 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            미국 진출에서 가장 비싼 비용은
            <br />
            <span className="text-brand-600">실패 비용입니다</span>
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-slate-600">
            계정 정지, 라벨 클레임, 플랫폼 정책 위반.
            <br />
            터진 다음에 고치면 늦습니다.
            <br />
            <strong className="text-slate-900">
              ComplianceOS는 리스크를 사전에 줄입니다.
            </strong>
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/signup"
              className="w-full rounded-lg bg-brand-600 px-8 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:w-auto"
            >
              무료로 체크리스트 받기
            </Link>
            <Link
              href="#how-it-works"
              className="w-full rounded-lg border border-slate-300 px-8 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
            >
              어떻게 작동하나요?
            </Link>
          </div>
        </div>
      </section>

      {/* ===== PAIN POINTS ===== */}
      <section className="border-y border-slate-100 bg-slate-50 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-4 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            이런 문제, 겪고 계시죠?
          </h2>
          <p className="mb-12 text-center text-slate-500">
            한국 브랜드의 미국 진출에서 반복되는 패턴입니다
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {PAIN_POINTS.map((pain) => (
              <div
                key={pain.title}
                className="rounded-xl border border-red-100 bg-white p-6"
              >
                <div className="mb-3 text-2xl">{pain.emoji}</div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  {pain.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-500">
                  {pain.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how-it-works" className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-4 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            3단계로 리스크를 줄입니다
          </h2>
          <p className="mb-12 text-center text-slate-500">
            법률 자문이 아닙니다. 운영 가능한 컴플라이언스 시스템입니다.
          </p>
          <div className="grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                  {i + 1}
                </div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== WHAT YOU GET ===== */}
      <section className="border-y border-slate-100 bg-slate-50 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-12 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            ComplianceOS가 제공하는 것
          </h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="flex gap-4 rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  {feat.icon}
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-500">
                    {feat.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRICING ===== */}
      <section id="pricing" className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-4 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            심플한 요금제
          </h2>
          <p className="mb-12 text-center text-slate-500">
            시작은 무료. 필요할 때 업그레이드하세요.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl border p-6 ${
                  plan.featured
                    ? "border-brand-300 bg-brand-50 ring-1 ring-brand-300"
                    : "border-slate-200 bg-white"
                }`}
              >
                {plan.featured && (
                  <div className="mb-3 inline-block rounded-full bg-brand-600 px-3 py-0.5 text-xs font-medium text-white">
                    추천
                  </div>
                )}
                <h3 className="text-lg font-bold text-slate-900">
                  {plan.name}
                </h3>
                <div className="my-4">
                  <span className="text-3xl font-bold text-slate-900">
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-sm text-slate-500">
                      {plan.period}
                    </span>
                  )}
                </div>
                <p className="mb-6 text-sm text-slate-500">
                  {plan.description}
                </p>
                <ul className="mb-6 space-y-2">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-slate-600"
                    >
                      <svg
                        className="mt-0.5 h-4 w-4 shrink-0 text-green-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={`block w-full rounded-lg py-2.5 text-center text-sm font-medium transition ${
                    plan.featured
                      ? "bg-brand-600 text-white hover:bg-brand-700"
                      : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="border-t border-slate-100 bg-slate-50 px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-12 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            자주 묻는 질문
          </h2>
          <div className="space-y-6">
            {FAQS.map((faq) => (
              <div
                key={faq.q}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="mb-2 font-semibold text-slate-900">{faq.q}</h3>
                <p className="text-sm leading-relaxed text-slate-500">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl rounded-2xl bg-brand-600 px-8 py-12 text-center">
          <h2 className="mb-4 text-2xl font-bold text-white sm:text-3xl">
            리스크를 줄이는 첫 번째 단계
          </h2>
          <p className="mb-8 text-brand-100">
            5분이면 첫 체크리스트 리포트를 받을 수 있습니다
          </p>
          <Link
            href="/signup"
            className="inline-block rounded-lg bg-white px-8 py-3.5 text-base font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            무료로 시작하기
          </Link>
        </div>
      </section>

      {/* ===== DISCLAIMER + FOOTER ===== */}
      <footer className="border-t border-slate-200 px-6 py-12">
        <div className="mx-auto max-w-5xl">
          {/* Disclaimer */}
          <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs leading-relaxed text-amber-800">
              <strong>⚠️ 법적 고지:</strong> ComplianceOS는 법률 자문 서비스가
              아닙니다. 본 서비스에서 제공하는 체크리스트, 리스크 스코어, 수정
              제안은 참고 목적이며, 법적 효력이 없습니다. 실제 규제 준수 여부는
              반드시 해당 분야 전문 변호사 또는 컨설턴트와 확인하시기 바랍니다.
              ComplianceOS is not a law firm and does not provide legal advice.
              Checklists, risk scores, and suggestions are for informational
              purposes only.
            </p>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 text-sm text-slate-500 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-brand-600">
                <span className="text-xs font-bold text-white">C</span>
              </div>
              <span className="font-medium text-slate-700">ComplianceOS</span>
            </div>
            <p>
              © {new Date().getFullYear()} ComplianceOS Inc. Delaware C-Corp.
              All rights reserved.
            </p>
            <div className="flex gap-4">
              <Link href="/terms" className="hover:text-slate-900">
                이용약관
              </Link>
              <Link href="/privacy" className="hover:text-slate-900">
                개인정보처리방침
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}

// ============================================
// DATA
// ============================================

const PAIN_POINTS = [
  {
    emoji: "🚫",
    title: "계정 정지",
    description:
      "Amazon 리스팅 삭제, TikTok 광고 반려. 한 번 정지되면 복구에 수 주~수 개월. 매출 손실은 덤.",
  },
  {
    emoji: "⚠️",
    title: "라벨/클레임 위반",
    description:
      "FDA drug claim, FTC 과장광고. '치료' 한 단어가 전체 SKU를 위험에 빠뜨립니다.",
  },
  {
    emoji: "📦",
    title: "운영 리스크",
    description:
      "반품 정책 미비, CS 대응 지연, 보험 미가입. 작은 빈틈이 큰 비용이 됩니다.",
  },
];

const STEPS = [
  {
    title: "제품 등록 & 문서 업로드",
    description:
      "SKU를 등록하고 라벨, 성분표, 마케팅 카피를 업로드하세요. PDF, 이미지, 텍스트 모두 지원합니다.",
  },
  {
    title: "자동 체크리스트 & 리스크 스캔",
    description:
      "FDA 라벨, Amazon 정책, TikTok 광고, 운영 리스크를 자동으로 점검합니다. 위험 항목은 즉시 플래그됩니다.",
  },
  {
    title: "리포트 & 수정 제안",
    description:
      "리스크 스코어와 수정 권장 문구를 리포트로 받으세요. PDF 다운로드, 팀 공유까지 한 번에.",
  },
];

const FEATURES = [
  {
    icon: "✓",
    title: "산업별 체크리스트",
    description:
      "K-Beauty, 퍼스널케어에 특화된 FDA/FTC/플랫폼 정책 체크리스트. 45개+ 항목.",
  },
  {
    icon: "⚡",
    title: "리스크 스코어",
    description:
      "문서 업로드만 하면 리스크 레벨(Low/Medium/High)과 점수를 바로 확인.",
  },
  {
    icon: "✏️",
    title: "수정 권장 문구",
    description:
      "'치료' → '피부 컨디션 관리에 도움'. 위험 표현을 안전한 대안으로 바로 변환.",
  },
  {
    icon: "📄",
    title: "리포트 & 공유",
    description:
      "PDF 다운로드, 링크 공유. 팀원이나 파트너에게 리포트를 바로 전달하세요.",
  },
];

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "",
    description: "체크리스트로 현재 상태를 파악하세요",
    featured: false,
    cta: "무료로 시작",
    features: [
      "워크스페이스 1개",
      "SKU 3개",
      "기본 체크리스트 (라벨/클레임)",
      "리스크 스코어 확인",
    ],
  },
  {
    name: "Pro",
    price: "$49",
    period: "/월",
    description: "리포트 공유와 PDF까지",
    featured: true,
    cta: "Pro 시작하기",
    features: [
      "Free 전부 포함",
      "SKU 무제한",
      "전체 체크리스트 (4종)",
      "PDF 리포트 다운로드",
      "공유 링크 생성",
      "수정 권장 문구",
    ],
  },
  {
    name: "Team",
    price: "$149",
    period: "/월",
    description: "팀과 함께 관리하세요",
    featured: false,
    cta: "Team 시작하기",
    features: [
      "Pro 전부 포함",
      "워크스페이스 3개",
      "팀 멤버 초대 (5명)",
      "감사 로그",
      "우선 지원",
    ],
  },
];

const FAQS = [
  {
    q: "ComplianceOS는 법률 자문 서비스인가요?",
    a: "아닙니다. ComplianceOS는 규정 준수를 돕는 운영 도구입니다. 법적 효력이 있는 자문이 아니며, 최종 판단은 전문 변호사와 함께 하시기 바랍니다.",
  },
  {
    q: "어떤 산업에 적용할 수 있나요?",
    a: "현재는 K-Beauty / 퍼스널케어에 특화되어 있습니다. F&B, 기능성 식품, 펫 분야는 곧 지원 예정입니다.",
  },
  {
    q: "체크리스트는 어떻게 만들어졌나요?",
    a: "FDA 규정, FTC 광고 가이드라인, Amazon Seller Policy, TikTok Shop Policy를 기반으로 실무 전문가가 작성했습니다. 지속적으로 업데이트됩니다.",
  },
  {
    q: "무료 플랜으로 충분한가요?",
    a: "기본적인 리스크 파악에는 충분합니다. 리포트 PDF 다운로드나 팀 공유가 필요하시면 Pro 플랜을 추천합니다.",
  },
  {
    q: "데이터는 안전한가요?",
    a: "모든 데이터는 Supabase의 Row Level Security로 보호됩니다. 본인의 워크스페이스 데이터만 접근 가능하며, 타 유저의 데이터에 접근할 수 없습니다.",
  },
];

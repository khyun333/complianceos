# ComplianceOS — MVP

> 🇰🇷→🇺🇸 US Market Compliance SaaS for Korean Brands
> "미국 진출에서 가장 비싼 비용은 실패 비용입니다"

---

## 🎬 가입 → 결제 → Pro 해금 데모 시나리오

```
1. /signup → 이메일+비밀번호 가입 → 자동 로그인 (or 이메일 확인)
2. → /onboarding → 워크스페이스 생성 → subscriptions row (plan=free, status=active) 자동 생성
3. → /workspaces/{id} 대시보드 진입
4. → /workspaces/{id}/billing → "Pro로 업그레이드" 클릭
5. → Stripe Checkout (테스트 카드: 4242 4242 4242 4242)
6. → Webhook → subscriptions.plan='pro', status='active' 업데이트
7. → /workspaces/{id}/billing?success=true → "결제 완료" 배너
8. → PDF/공유/리라이트 등 Pro 기능 즉시 해금
9. → "구독 관리" 클릭 → Stripe Billing Portal
10. → "상태 새로고침" 버튼으로 UI 즉시 반영
```

---

## ⚙️ Setup + Test Checklist

### 1. Environment Variables (`.env.local`)

```bash
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Supabase (Dashboard → Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Stripe (Dashboard → Developers → API Keys)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # from `stripe listen` output

# Stripe Price IDs (Dashboard → Products → Create Product)
# Pro: $49/month recurring
STRIPE_PRO_PRICE_ID=price_...
# Team: $149/month recurring (optional for MVP)
STRIPE_TEAM_PRICE_ID=price_...
```

### 2. Supabase Settings

```
Dashboard → Auth → URL Configuration:
  Site URL:      http://localhost:3000  (prod: https://your-domain.com)
  Redirect URLs: http://localhost:3000/api/auth/callback
                 http://localhost:3000/auth/callback
                 https://your-domain.com/api/auth/callback

Dashboard → Auth → Providers:
  Email: Enabled (toggle Confirm email ON/OFF as needed)
  Google: (optional) Client ID + Secret from Google Cloud Console
```

### 3. Database Migrations

```bash
# Apply all migrations
supabase db push

# Or run manually in Supabase SQL Editor:
# - supabase/migrations/001_schema.sql
# - supabase/migrations/002_rls.sql
# - supabase/migrations/003_subscriptions_v2.sql

# Ensure subscriptions table has UNIQUE constraint on workspace_id:
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_workspace_id_key UNIQUE (workspace_id);
```

### 4. Stripe Webhook (Local Dev)

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe login
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe

# Copy the webhook secret (whsec_...) → STRIPE_WEBHOOK_SECRET in .env.local
# Required events:
#   checkout.session.completed
#   customer.subscription.updated
#   customer.subscription.deleted
#   invoice.payment_failed
```

### 5. Test Flow

```bash
npm run dev

# 1. Open http://localhost:3000/signup
# 2. Create account → lands on /onboarding
# 3. Create workspace → redirects to dashboard
# 4. Go to Billing → click "Pro로 업그레이드"
# 5. Use test card 4242 4242 4242 4242, any future expiry, any CVC
# 6. Verify webhook received in stripe listen terminal
# 7. Verify /billing shows "Pro" as current plan
# 8. Click "구독 관리" → Stripe Billing Portal opens
# 9. Click "🔄 상태 새로고침" → confirms Pro status
```

---

## Quick Start

```bash
npm install
cp .env.local.example .env.local   # Fill in your keys
npm run dev                         # → http://localhost:3000
```

### Risk Engine Test
```bash
npx tsx src/lib/risk-engine.test.ts
```

### Deploy
```bash
vercel --prod  # See DEPLOY.md for full guide
```

---

## Full Setup

### 1. Supabase
- New Project → SQL Editor:
  - `supabase/migrations/001_schema.sql`
  - `supabase/migrations/002_schema_part2.sql`
  - `src/data/seed.sql`
- Auth → Email 활성화

### 2. Stripe
- Products: Pro ($49/mo), Team ($149/mo)
- Webhook: `https://your-domain/api/webhooks/stripe`
- Events: `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_failed`

### 3. Environment Variables
See `.env.local.example` for all required keys.

---

## Architecture

```
src/
├── app/
│   ├── page.tsx                    # 랜딩 (Hero/Pain/Steps/Pricing/FAQ)
│   ├── (auth)/                     # Login, Signup
│   ├── (dashboard)/
│   │   ├── onboarding/             # 워크스페이스 생성
│   │   └── workspaces/[id]/
│   │       ├── page.tsx            # 대시보드 홈
│   │       ├── products/           # SKU CRUD
│   │       │   └── [productId]/
│   │       │       ├── checklist/  # 체크리스트 점검
│   │       │       ├── scan/       # 리스크 스캔
│   │       │       └── report/     # 리포트/PDF/공유
│   │       ├── billing/            # Stripe 결제
│   │       └── settings/           # 팀 멤버 관리
│   ├── api/
│   │   ├── auth/callback/          # OAuth 콜백
│   │   ├── stripe/checkout/        # Checkout Session
│   │   ├── stripe/portal/          # Customer Portal
│   │   └── webhooks/stripe/        # Webhook 핸들러
│   └── share/[token]/              # 공개 리포트 (로그인 불필요)
├── components/
│   ├── ui/                         # Button, Input, Card, Badge, Modal
│   ├── layout/                     # Sidebar, Header
│   ├── checklist/                  # RiskGauge, FlaggedText, Alternatives
│   ├── document/                   # FileUpload
│   └── report/                     # ReportView
├── lib/
│   ├── risk-engine.ts              # ⭐ 한/영 30+ 룰 스캔
│   ├── risk-engine.test.ts         # 8개 테스트 케이스
│   ├── stripe.ts                   # Stripe + 플랜 설정
│   ├── feature-gate.ts             # 기능 제한 체크
│   ├── pdf-export.ts               # PDF/HTML 내보내기
│   ├── audit.ts                    # 감사 로그
│   ├── auth.ts                     # 서버 인증 헬퍼
│   ├── utils.ts                    # cn, 날짜, 파일 크기
│   ├── supabase/                   # Client, Server, Middleware
│   └── actions/                    # Server Actions
│       ├── products.ts
│       ├── documents.ts
│       ├── checklists.ts
│       ├── risk-scan.ts
│       └── reports.ts
├── data/
│   ├── templates/                  # 체크리스트 JSON 4종
│   └── seed.sql                    # DB 시드
└── types/                          # TypeScript 타입
```

---

## Core Flow

```
가입 → 워크스페이스 생성 → SKU 등록 → 체크리스트 자동 생성
→ 항목별 Pass/Fail 체크 → 리스크 스코어
→ 마케팅 카피 스캔 → 위험 표현 플래그 + 대체 문구
→ 리포트 생성 → PDF 다운로드 / 링크 공유
→ Stripe 구독 결제 (Free / Pro / Team)
```

---

## Plans & Feature Gating

| Feature | Free | Pro ($49) | Team ($149) |
|---------|------|-----------|-------------|
| SKU 등록 | 3개 | 무제한 | 무제한 |
| 기본 체크리스트 | ✓ | ✓ | ✓ |
| 리스크 스코어 | ✓ | ✓ | ✓ |
| 전체 체크리스트 4종 | — | ✓ | ✓ |
| PDF 다운로드 | — | ✓ | ✓ |
| 공유 링크 | — | ✓ | ✓ |
| 수정 권장 문구 | — | ✓ | ✓ |
| 팀 멤버 초대 | — | — | 5명 |
| 감사 로그 | — | — | ✓ |

---

## Sprint Completion

- [x] Stage 1: Bootstrap + DB/RLS + Seed + Risk Engine + Landing
- [x] Stage 2: Auth UI + Workspace Onboarding + App Shell
- [x] Stage 3: Product(SKU) + Checklist Instance + Upload
- [x] Stage 4: Risk Scoring + Flags + Safer Copy Suggestions
- [x] Stage 5: Report (Share Link + PDF Export)
- [x] Stage 6: Billing (Stripe) + Feature Gating + Deploy

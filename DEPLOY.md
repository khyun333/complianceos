# ComplianceOS — 배포 가이드

## 1. 사전 준비

### Supabase
1. [supabase.com](https://supabase.com) → New Project
2. SQL Editor에서 마이그레이션 실행:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_schema_part2.sql`
3. 시드 데이터: `src/data/seed.sql`
4. Auth → Email 활성화 (Google OAuth 선택사항)
5. Settings → API에서 URL + Keys 복사

### Stripe
1. [dashboard.stripe.com](https://dashboard.stripe.com)
2. Products 생성:
   - **Pro**: $49/월 → Price ID 복사
   - **Team**: $149/월 → Price ID 복사
3. Developers → Webhooks → Add endpoint:
   - URL: `https://your-domain.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
   - Signing secret 복사

### 도메인 (선택)
- Vercel에서 커스텀 도메인 연결 가능
- DNS 설정: CNAME → cname.vercel-dns.com

---

## 2. Vercel 배포

### Option A: CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

### Option B: Git 연동
1. GitHub에 레포 푸시
2. [vercel.com](https://vercel.com) → New Project → Import
3. Framework: Next.js (자동 감지)
4. Build settings: 기본값 유지

---

## 3. 환경변수 설정

Vercel Dashboard → Settings → Environment Variables:

| Variable | Value | Env |
|----------|-------|-----|
| `NEXT_PUBLIC_APP_URL` | `https://your-domain.com` | All |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxx.supabase.co` | All |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | All |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | All |
| `STRIPE_SECRET_KEY` | `sk_live_...` | All |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | All |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_...` | All |
| `STRIPE_PRO_PRICE_ID` | `price_...` | All |
| `STRIPE_TEAM_PRICE_ID` | `price_...` | All |

⚠️ Production에서는 `sk_test_` → `sk_live_`로 교체

---

## 4. Stripe Webhook URL 업데이트

배포 후 실제 URL로 webhook 엔드포인트 업데이트:
```
https://your-domain.com/api/webhooks/stripe
```

---

## 5. 체크리스트

- [ ] Supabase 프로젝트 생성
- [ ] DB 마이그레이션 실행 (001, 002)
- [ ] 시드 데이터 삽입
- [ ] Auth Email 활성화
- [ ] Stripe 상품 생성 (Pro, Team)
- [ ] Stripe Webhook 설정
- [ ] Vercel 배포
- [ ] 환경변수 설정
- [ ] 커스텀 도메인 연결 (선택)
- [ ] Stripe Webhook URL 업데이트
- [ ] 테스트: 가입 → 제품 등록 → 체크리스트 → 리포트 → 결제

---

## 6. 문제 해결

### Build 실패
```bash
# 로컬에서 먼저 빌드 테스트
npm run build
```

### Supabase 연결 오류
- URL과 Key가 정확한지 확인
- RLS 정책이 적용되었는지 확인

### Stripe Webhook 수신 안 됨
```bash
# 로컬 테스트:
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

### 세션 유지 안 됨
- `middleware.ts`가 쿠키를 올바르게 처리하는지 확인
- Supabase Auth 설정에서 Site URL이 올바른지 확인

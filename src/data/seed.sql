-- ============================================
-- ComplianceOS — Checklist Template Seed Data
-- Run in Supabase SQL Editor after schema migration
-- ============================================

-- K-Beauty Label & Claim Compliance (US/FDA)
INSERT INTO checklist_templates (name, description, industry, risk_type, channel, is_default, items)
VALUES (
  'K-Beauty Label & Claim Compliance (US/FDA)',
  'FDA 기준 K-뷰티 제품 라벨/클레임 필수 점검 항목',
  'k-beauty',
  'label_claim',
  'general',
  true,
  '[
    {"id":"lc-001","question":"제품명에 drug claim이 포함되어 있지 않은가?","description":"치료, 완치, cure, treat 등의 표현이 제품명에 포함되면 FDA drug 분류 리스크","severity":"high","category":"label"},
    {"id":"lc-002","question":"전성분 표기가 INCI 기준으로 되어 있는가?","description":"미국 판매 시 INCI name 사용 필수","severity":"high","category":"label"},
    {"id":"lc-003","question":"전성분이 함량 순서대로 나열되어 있는가?","description":"FDA 규정상 1% 초과 성분은 함량 내림차순 배열 필수","severity":"high","category":"label"},
    {"id":"lc-004","question":"제조사/수입자 정보가 영문으로 표기되어 있는가?","description":"미국 내 책임 업체 이름, 주소 필수","severity":"high","category":"label"},
    {"id":"lc-005","question":"Net weight/volume이 미국 단위(oz, fl oz)로 표기되어 있는가?","description":"미터법과 미국 관용 단위 병기 또는 미국 단위 필수","severity":"medium","category":"label"},
    {"id":"lc-006","question":"사용법/주의사항이 영문으로 표기되어 있는가?","description":"Directions for use + Warnings 영문 필수","severity":"medium","category":"label"},
    {"id":"lc-007","question":"anti-aging/주름 개선 표현이 구조 변경을 암시하지 않는가?","description":"reduces the appearance of fine lines는 OK, eliminates wrinkles는 drug claim","severity":"high","category":"claim"},
    {"id":"lc-008","question":"미백/whitening 표현 대신 brightening을 사용하고 있는가?","description":"Skin whitening은 OTC drug claim. Brightening은 cosmetic claim","severity":"high","category":"claim"},
    {"id":"lc-009","question":"SPF 표기 제품이 FDA Sunscreen 모노그래프 기준을 충족하는가?","description":"SPF 클레임 시 OTC drug 등록 필요","severity":"high","category":"claim"},
    {"id":"lc-010","question":"Color additive가 FDA 승인 목록에 있는가?","description":"한국에서 허용되지만 미국에서 금지된 색소 확인","severity":"high","category":"ingredient"},
    {"id":"lc-011","question":"Natural/Organic 표현에 근거 자료가 있는가?","description":"FTC 기준 natural/organic 클레임은 입증 가능해야 함","severity":"medium","category":"claim"},
    {"id":"lc-012","question":"Hypoallergenic 표현 사용 시 테스트 데이터가 있는가?","description":"FTC는 substantiation 요구 가능","severity":"low","category":"claim"},
    {"id":"lc-013","question":"Prop 65 경고 문구가 필요한 성분이 포함되어 있는가?","description":"캘리포니아 판매 시 Proposition 65 확인 필수","severity":"medium","category":"label"},
    {"id":"lc-014","question":"패키지에 한국어만 표기된 부분이 없는가?","description":"미국 판매 제품의 필수 정보는 모두 영문 필요","severity":"medium","category":"label"},
    {"id":"lc-015","question":"마케팅 자료에 법률 자문 아님 디스클레이머가 포함되어 있는가?","description":"컴플라이언스 리포트 결과에 법적 효력이 없음을 명시","severity":"low","category":"disclaimer"}
  ]'::jsonb
);

-- Amazon US Marketplace Policy Compliance
INSERT INTO checklist_templates (name, description, industry, risk_type, channel, is_default, items)
VALUES (
  'Amazon US Marketplace Policy Compliance',
  'Amazon Seller Central 정책 기준 K-뷰티 상품 리스팅 점검',
  'k-beauty',
  'platform_policy',
  'amazon',
  true,
  '[
    {"id":"amz-001","question":"상품 타이틀에 FDA approved 문구가 없는가?","description":"FDA는 화장품을 approve하지 않음. 즉시 리스팅 제거 사유","severity":"high","category":"listing"},
    {"id":"amz-002","question":"메인 이미지가 흰색 배경(RGB 255,255,255)인가?","description":"Amazon 메인 이미지 정책: 순백 배경 필수","severity":"medium","category":"listing"},
    {"id":"amz-003","question":"Before/After 이미지를 사용하고 있지 않은가?","description":"Beauty 카테고리에서 before/after 비교 이미지 사용 제한","severity":"medium","category":"listing"},
    {"id":"amz-004","question":"Bullet points에 medical claim이 없는가?","description":"치료, cure 등의 표현은 리스팅 제거 + 계정 정지 위험","severity":"high","category":"listing"},
    {"id":"amz-005","question":"Pesticide claim이 없는가?","description":"EPA pesticide claim에 해당하면 Amazon에서 즉시 제거","severity":"high","category":"listing"},
    {"id":"amz-006","question":"Restricted ingredients가 포함되어 있지 않은가?","description":"Amazon 금지 성분 목록 확인","severity":"high","category":"ingredient"},
    {"id":"amz-007","question":"A+ Content에 경쟁사 비교 표현이 없는가?","description":"A+ Content에서 타사 제품 직접 비교 금지","severity":"medium","category":"listing"},
    {"id":"amz-008","question":"리뷰 유도/인센티브 표현이 없는가?","description":"인서트 카드에 리뷰 유도 표현 → 계정 정지 사유","severity":"high","category":"policy"},
    {"id":"amz-009","question":"가격 표시가 MSRP 비교 가격 정책을 준수하는가?","description":"과도한 할인 표시는 정책 위반 가능","severity":"low","category":"listing"},
    {"id":"amz-010","question":"상품 설명에 외부 사이트 URL이 포함되어 있지 않은가?","description":"Amazon 외부로 트래픽 유도하는 URL 금지","severity":"medium","category":"policy"},
    {"id":"amz-011","question":"FBA 라벨링 요구사항을 충족하는가?","description":"FBA 입고 시 FNSKU 바코드, 폴리백 질식 경고 필수","severity":"medium","category":"operation"},
    {"id":"amz-012","question":"카테고리별 인증서가 준비되어 있는가?","description":"Beauty 카테고리 ungating 시 인보이스/인증서 필요","severity":"medium","category":"policy"}
  ]'::jsonb
);

-- TikTok Shop / Ads Policy Compliance
INSERT INTO checklist_templates (name, description, industry, risk_type, channel, is_default, items)
VALUES (
  'TikTok Shop / Ads Policy Compliance',
  'TikTok Shop 입점 및 광고 정책 기준 K-뷰티 점검',
  'k-beauty',
  'platform_policy',
  'tiktok',
  true,
  '[
    {"id":"tt-001","question":"광고 영상에 medical claim이 포함되어 있지 않은가?","description":"치료 등 표현 → 광고 반려 + 계정 제한","severity":"high","category":"ad_policy"},
    {"id":"tt-002","question":"Before/After 콘텐츠가 TikTok 가이드라인을 준수하는가?","description":"과도한 before/after → 오해 유발 콘텐츠 분류 가능","severity":"medium","category":"ad_policy"},
    {"id":"tt-003","question":"인플루언서 콘텐츠에 #ad #sponsored 표기가 있는가?","description":"FTC 규정: 유료 파트너십 공개 필수","severity":"high","category":"ad_policy"},
    {"id":"tt-004","question":"TikTok Shop 금지 카테고리에 해당하지 않는가?","description":"처방약, 의료기기 등은 TikTok Shop 판매 불가","severity":"high","category":"platform"},
    {"id":"tt-005","question":"100% 효과 같은 절대적 표현이 없는가?","description":"TikTok 광고 정책에서 unsubstantiated absolute claim 금지","severity":"medium","category":"ad_policy"},
    {"id":"tt-006","question":"사용자 UGC에 대한 관리 기준이 있는가?","description":"UGC 과장 클레임도 브랜드 책임","severity":"low","category":"operation"},
    {"id":"tt-007","question":"제품 패키지/라벨 이미지가 실물과 일치하는가?","description":"이미지와 실물 불일치 시 반품률 증가","severity":"medium","category":"listing"},
    {"id":"tt-008","question":"반품/환불 정책이 TikTok Shop 기준을 충족하는가?","description":"TikTok Shop 기본 반품 정책 30일","severity":"medium","category":"operation"}
  ]'::jsonb
);

-- US Operations & Logistics Readiness
INSERT INTO checklist_templates (name, description, industry, risk_type, channel, is_default, items)
VALUES (
  'US Operations & Logistics Readiness',
  'K-뷰티 브랜드 미국 운영 체계 점검',
  'k-beauty',
  'operational',
  'general',
  true,
  '[
    {"id":"ops-001","question":"미국 내 반품 처리 프로세스가 수립되어 있는가?","description":"반품 주소가 미국 내에 있는지 확인","severity":"high","category":"returns"},
    {"id":"ops-002","question":"영어 CS 대응 체계가 있는가?","description":"24-48시간 내 영어 응대 필요","severity":"high","category":"cs"},
    {"id":"ops-003","question":"3PL 계약에 SLA가 포함되어 있는가?","description":"출고 리드타임, 오배송률 등 SLA 명시 필요","severity":"medium","category":"logistics"},
    {"id":"ops-004","question":"제품 보험(Product Liability Insurance)에 가입되어 있는가?","description":"Amazon은 월 매출 $10K 초과 시 보험 증명 요구","severity":"high","category":"legal"},
    {"id":"ops-005","question":"수입 통관에 필요한 서류가 준비되어 있는가?","description":"FDA 화장품 자발적 등록, CBP 통관, 원산지 증명","severity":"high","category":"import"},
    {"id":"ops-006","question":"재고 관리 시스템이 유통기한 추적을 지원하는가?","description":"화장품 유통기한/PAO 관리. FIFO 출고 필수","severity":"medium","category":"logistics"},
    {"id":"ops-007","question":"리콜 대응 프로세스가 문서화되어 있는가?","description":"FDA 자발적 리콜 시 대응 절차","severity":"medium","category":"legal"},
    {"id":"ops-008","question":"세금 처리(Sales Tax) 체계가 설정되어 있는가?","description":"미국 주별 Sales Tax nexus 확인","severity":"medium","category":"finance"},
    {"id":"ops-009","question":"소비자 불만/부작용 보고 체계가 있는가?","description":"FDA MedWatch 보고 대상 부작용 접수 시 대응 절차","severity":"high","category":"cs"},
    {"id":"ops-010","question":"현지 파트너 연락 체계가 수립되어 있는가?","description":"규제/법률/물류 이슈 시 현지 파트너 연락","severity":"low","category":"operation"}
  ]'::jsonb
);

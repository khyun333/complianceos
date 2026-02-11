import Stripe from "stripe";

// Server-side Stripe client
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
  typescript: true,
});

// ============================================
// PLAN CONFIGURATION
// ============================================
export type PlanId = "free" | "pro" | "team";

export interface PlanConfig {
  id: PlanId;
  name: string;
  price: number; // monthly USD
  stripePriceId: string | null; // null for free
  features: string[];
  limits: {
    workspaces: number;
    products: number;
    members: number;
    shareLinks: boolean;
    pdfExport: boolean;
    auditLog: boolean;
  };
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    stripePriceId: null,
    features: [
      "워크스페이스 1개",
      "SKU 3개",
      "기본 체크리스트",
      "리스크 스코어 확인",
    ],
    limits: {
      workspaces: 1,
      products: 3,
      members: 1,
      shareLinks: false,
      pdfExport: false,
      auditLog: false,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 99,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID ?? "",
    features: [
      "Free 전부 포함",
      "SKU 무제한",
      "전체 체크리스트 4종",
      "PDF 리포트 다운로드",
      "공유 링크 생성",
      "수정 권장 문구",
    ],
    limits: {
      workspaces: 1,
      products: 999,
      members: 1,
      shareLinks: true,
      pdfExport: true,
      auditLog: false,
    },
  },
  team: {
    id: "team",
    name: "Team",
    price: 299,
    stripePriceId: process.env.STRIPE_TEAM_PRICE_ID ?? "",
    features: [
      "Pro 전부 포함",
      "워크스페이스 3개",
      "팀 멤버 5명",
      "감사 로그",
      "우선 지원",
    ],
    limits: {
      workspaces: 3,
      products: 999,
      members: 5,
      shareLinks: true,
      pdfExport: true,
      auditLog: true,
    },
  },
};

export function getPlan(planId: string): PlanConfig {
  return PLANS[planId as PlanId] ?? PLANS.free;
}

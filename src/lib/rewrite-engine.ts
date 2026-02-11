// src/lib/rewrite-engine.ts
// Deterministic copy rewrite engine for compliance-safe marketing copy.
// Produces 3 variants + platform-specific guidance.

import type { FlaggedPhrase } from "@/types";

// ============================================
// REWRITE RULES
// ============================================

interface RewriteRule {
  pattern: RegExp;
  conservative: string;
  balanced: string;
  aggressive: string;
}

const REWRITE_RULES: RewriteRule[] = [
  // Medical claims
  { pattern: /\bcure[sd]?\b/gi, conservative: "supports skin health", balanced: "helps improve", aggressive: "helps visibly improve" },
  { pattern: /\btreat(?:s|ment)?\b/gi, conservative: "supports", balanced: "helps manage", aggressive: "targets" },
  { pattern: /\bheal(?:s|ing)?\b/gi, conservative: "soothes", balanced: "helps soothe", aggressive: "calms and soothes" },
  { pattern: /치료/g, conservative: "피부 건강 지원", balanced: "피부 컨디션 관리에 도움", aggressive: "집중 관리" },
  { pattern: /완치|치유/g, conservative: "진정에 도움", balanced: "피부 진정", aggressive: "피부 진정 케어" },
  { pattern: /처방/g, conservative: "전문 포뮬러", balanced: "프로페셔널 포뮬러", aggressive: "더마 포뮬러" },
  
  // Absolute claims
  { pattern: /100%\s*(?:효과|guaranteed|effective)/gi, conservative: "formulated to help", balanced: "clinically tested", aggressive: "proven formula" },
  { pattern: /\bguarantee[sd]?\b/gi, conservative: "designed to help", balanced: "formulated to support", aggressive: "clinically developed" },
  { pattern: /\b(?:instant|immediate)\s+results?\b/gi, conservative: "gradual improvement", balanced: "visible improvement over time", aggressive: "fast-acting formula" },
  { pattern: /즉시\s*효과|즉각적/g, conservative: "점진적 개선", balanced: "꾸준한 사용으로 개선", aggressive: "빠른 체감" },
  
  // FDA claims
  { pattern: /\bFDA\s*(?:approved|승인)\b/gi, conservative: "compliant with US regulations", balanced: "formulated under US safety standards", aggressive: "meets US regulatory standards" },
  { pattern: /의사\s*추천|doctor\s*recommended/gi, conservative: "developed with skincare expertise", balanced: "dermatologist-tested", aggressive: "expert-formulated" },
  { pattern: /\bclinically\s+proven\b/gi, conservative: "clinically tested", balanced: "clinically evaluated", aggressive: "backed by clinical studies" },
  
  // Absolute removal claims
  { pattern: /주름\s*제거|remove\s*wrinkles?/gi, conservative: "helps minimize the appearance of fine lines", balanced: "helps reduce the look of wrinkles", aggressive: "targets visible wrinkles" },
  { pattern: /여드름\s*제거|remove\s*acne/gi, conservative: "helps with blemish-prone skin", balanced: "helps reduce the appearance of blemishes", aggressive: "targets breakouts" },
  { pattern: /\banti[- ]?aging\b/gi, conservative: "age-defying", balanced: "helps with signs of aging", aggressive: "youth-restoring" },
  
  // Miracle/magic
  { pattern: /\bmiracle\b|기적/gi, conservative: "effective", balanced: "remarkable", aggressive: "breakthrough" },
  { pattern: /\bmagic(?:al)?\b|마법/gi, conservative: "specially formulated", balanced: "advanced formula", aggressive: "transformative" },
];

// ============================================
// PLATFORM GUIDANCE
// ============================================

interface PlatformGuidance {
  platform: string;
  icon: string;
  risks: string[];
  requirements: string[];
  tips: string[];
}

function generatePlatformGuidance(flags: FlaggedPhrase[]): PlatformGuidance[] {
  const hasMedical = flags.some((f) => f.category === "medical_claim");
  const hasAbsolute = flags.some((f) => f.category === "absolute_claim" || f.category === "performance_claim");
  const hasFDA = flags.some((f) => f.category === "regulatory_claim");
  const hasHigh = flags.some((f) => f.severity === "high");

  return [
    {
      platform: "Amazon",
      icon: "📦",
      risks: [
        ...(hasHigh ? ["리스팅 정지 또는 ASIN 삭제 위험"] : []),
        ...(hasMedical ? ["Restricted Products Policy 위반 가능"] : []),
        ...(hasFDA ? ["'FDA approved' 표현 사용 시 즉시 삭제 대상"] : []),
        "Before/After 이미지 사용 불가 (뷰티 카테고리)",
      ],
      requirements: [
        "OTC Drug 클레임이 아닌 화장품 표현으로 수정",
        "모든 성분 INCI 표기 필요",
        "Net quantity, 제조사 주소 라벨 필수",
        ...(hasMedical ? ["의학적 효능 표현 전면 제거 필요"] : []),
      ],
      tips: [
        "Bullet points에 'helps', 'may help' 등 완화 표현 사용",
        "A+ Content에서 감성적 표현으로 대체",
        "리뷰 요청 시 효능 클레임 유도 금지 (FTC)",
      ],
    },
    {
      platform: "TikTok Shop",
      icon: "🎵",
      risks: [
        ...(hasHigh ? ["광고 심사 반려 및 계정 제한 위험"] : []),
        ...(hasAbsolute ? ["'100% 효과' 등 절대적 표현 심사 반려"] : []),
        "UGC 콘텐츠에서도 클레임 규정 적용",
        ...(hasMedical ? ["의료 클레임 포함 시 광고 즉시 중단"] : []),
      ],
      requirements: [
        "광고 소재 사전 심사 통과 필요",
        "인플루언서 콘텐츠에도 FTC 가이드라인 적용",
        ...(hasFDA ? ["FDA 관련 표현 완전 제거"] : []),
      ],
      tips: [
        "사용 경험 중심 표현으로 전환 ('I noticed...')",
        "Before/After 대신 사용 과정 중심 콘텐츠",
        "#ad, #sponsored 태그 필수",
      ],
    },
    {
      platform: "Meta (Instagram/Facebook)",
      icon: "📸",
      risks: [
        ...(hasHigh ? ["광고 계정 정지 위험"] : []),
        ...(hasMedical ? ["Health claim 관련 광고 자동 반려"] : []),
        "Personal health 카테고리 타겟팅 제한",
      ],
      requirements: [
        "Advertising Standards Authority 가이드라인 준수",
        "Landing page 카피도 동일 기준 적용",
        ...(hasAbsolute ? ["절대적 효능 표현 수정 필요"] : []),
      ],
      tips: [
        "라이프스타일 중심 크리에이티브",
        "제품 텍스처/사용감 중심 표현",
        "사용자 리뷰 인용 시 'individual results may vary' 추가",
      ],
    },
  ];
}

// ============================================
// MAIN REWRITE FUNCTION
// ============================================

export interface RewriteResult {
  conservative: string;
  balanced: string;
  aggressive: string;
}

export interface FullReportData {
  rewrites: RewriteResult;
  platformGuidance: PlatformGuidance[];
}

export function generateRewrites(inputText: string): RewriteResult {
  let conservative = inputText;
  let balanced = inputText;
  let aggressive = inputText;

  for (const rule of REWRITE_RULES) {
    conservative = conservative.replace(rule.pattern, rule.conservative);
    // Reset pattern since it's global
    rule.pattern.lastIndex = 0;
    balanced = balanced.replace(rule.pattern, rule.balanced);
    rule.pattern.lastIndex = 0;
    aggressive = aggressive.replace(rule.pattern, rule.aggressive);
    rule.pattern.lastIndex = 0;
  }

  return { conservative, balanced, aggressive };
}

export function generateFullReport(
  inputText: string,
  flags: FlaggedPhrase[],
): FullReportData {
  const rewrites = generateRewrites(inputText);
  const platformGuidance = generatePlatformGuidance(flags);

  return { rewrites, platformGuidance };
}

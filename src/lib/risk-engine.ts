// ============================================
// ComplianceOS Risk Engine v1 — Rule-Based
// Scans product copy for prohibited/risky terms
// Supports Korean + English mixed text
// ============================================

import type { RiskScanResult, FlaggedPhrase, SaferAlternative, RiskLevel } from "@/types";

// ============================================
// RULE DEFINITIONS
// ============================================

interface RiskRule {
  pattern: RegExp;
  category: string;
  severity: RiskLevel;
  label_ko: string;
  label_en: string;
  safer_ko: string;
  safer_en: string;
  reason: string;
}

// --- A) Medical / Drug Claims ---
const MEDICAL_CLAIM_RULES: RiskRule[] = [
  {
    pattern: /치료|cure|treats?\b/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "치료",
    label_en: "cure/treat",
    safer_ko: "피부 컨디션 관리에 도움",
    safer_en: "helps manage skin condition",
    reason: "FDA considers 'cure/treat' as drug claims. Cosmetics cannot claim to treat or cure conditions.",
  },
  {
    pattern: /완치|치유|heal(s|ing)?\b/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "완치/치유",
    label_en: "heal",
    safer_ko: "피부 진정에 도움을 줄 수 있음",
    safer_en: "may help soothe skin",
    reason: "Healing claims imply drug-level efficacy. Use 'soothe' or 'calm' instead.",
  },
  {
    pattern: /처방|prescription|prescribed/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "처방",
    label_en: "prescription",
    safer_ko: "전문 포뮬러",
    safer_en: "professional-grade formula",
    reason: "Implying prescription status for OTC cosmetics is a serious compliance violation.",
  },
  {
    pattern: /염증\s*제거|remove\s*inflammation|anti[\s-]*inflammator/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "염증 제거",
    label_en: "anti-inflammatory / remove inflammation",
    safer_ko: "피부 진정",
    safer_en: "calming / soothing",
    reason: "Anti-inflammatory claims position product as a drug. Use 'calming' or 'soothing'.",
  },
  {
    pattern: /항균|antibacteri|antimicrobi/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "항균",
    label_en: "antibacterial/antimicrobial",
    safer_ko: "깨끗한 피부 관리",
    safer_en: "helps keep skin clean",
    reason: "Antibacterial claims require FDA drug registration.",
  },
  {
    pattern: /아토피\s*(치료|개선|완화)|treat\s*eczema|cure\s*eczema|treat\s*atopic/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "아토피 치료/개선",
    label_en: "treat/cure eczema/atopic dermatitis",
    safer_ko: "민감성 피부에 적합한",
    safer_en: "suitable for sensitive skin",
    reason: "Claiming to treat eczema/atopic dermatitis makes the product a drug under FDA rules.",
  },
  {
    pattern: /여드름\s*(치료|제거|없앰)|treat\s*acne|cure\s*acne|clear\s*acne/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "여드름 치료/제거",
    label_en: "treat/cure/clear acne",
    safer_ko: "트러블 피부 관리에 도움",
    safer_en: "helps manage blemish-prone skin",
    reason: "Acne treatment claims require OTC drug monograph compliance.",
  },
  {
    pattern: /주름\s*제거|eliminate\s*wrinkles?|remove\s*wrinkles?/gi,
    category: "medical_claim",
    severity: "high",
    label_ko: "주름 제거",
    label_en: "eliminate/remove wrinkles",
    safer_ko: "주름 개선에 도움을 줄 수 있음",
    safer_en: "may help reduce the appearance of fine lines",
    reason: "Claiming to remove wrinkles implies structural change to skin (drug claim).",
  },
  {
    pattern: /세포\s*재생|cell\s*regenerat|tissue\s*repair/gi,
    category: "medical_claim",
    severity: "medium",
    label_ko: "세포 재생",
    label_en: "cell regeneration / tissue repair",
    safer_ko: "피부 활력 개선에 도움",
    safer_en: "helps improve skin vitality",
    reason: "Cell regeneration implies biological modification beyond cosmetic scope.",
  },
  {
    pattern: /콜라겐\s*생성|collagen\s*product|boost\s*collagen|stimulat\w*\s*collagen/gi,
    category: "medical_claim",
    severity: "medium",
    label_ko: "콜라겐 생성 촉진",
    label_en: "boosts/stimulates collagen production",
    safer_ko: "콜라겐 케어에 도움",
    safer_en: "supports collagen care",
    reason: "Claiming to stimulate collagen production implies drug-level mechanism of action.",
  },
];

// --- B) Guaranteed / Absolute Claims ---
const ABSOLUTE_CLAIM_RULES: RiskRule[] = [
  {
    pattern: /100\s*%\s*(효과|결과|guaranteed|effective)|100\s*퍼센트/gi,
    category: "absolute_claim",
    severity: "high",
    label_ko: "100% 효과",
    label_en: "100% guaranteed/effective",
    safer_ko: "높은 만족도",
    safer_en: "high satisfaction rate",
    reason: "Absolute guarantees are unsubstantiatable and violate FTC guidelines.",
  },
  {
    pattern: /무조건|unconditional(ly)?|guaranteed\s*results?/gi,
    category: "absolute_claim",
    severity: "high",
    label_ko: "무조건",
    label_en: "unconditionally / guaranteed results",
    safer_ko: "기대할 수 있는 결과",
    safer_en: "results you can expect",
    reason: "Unconditional claims cannot be substantiated for cosmetic products.",
  },
  {
    pattern: /즉시\s*(효과|결과|개선)|instant\s*(result|effect|improvement)/gi,
    category: "absolute_claim",
    severity: "medium",
    label_ko: "즉시 효과",
    label_en: "instant results",
    safer_ko: "빠른 체감",
    safer_en: "noticeable improvement",
    reason: "Instant result claims need clinical substantiation. Softer language recommended.",
  },
  {
    pattern: /단기간에|in\s*no\s*time|overnight\s*result/gi,
    category: "absolute_claim",
    severity: "medium",
    label_ko: "단기간에",
    label_en: "in no time / overnight results",
    safer_ko: "꾸준한 사용으로",
    safer_en: "with continued use",
    reason: "Time-based miracle claims need specific clinical backing.",
  },
  {
    pattern: /영구적|permanent(ly)?|forever\s*(change|fix|solve)/gi,
    category: "absolute_claim",
    severity: "high",
    label_ko: "영구적",
    label_en: "permanent",
    safer_ko: "지속적인 관리",
    safer_en: "long-lasting care",
    reason: "Permanent results claims for cosmetics are misleading.",
  },
];

// --- C) Exaggerated / Before-After Claims ---
const EXAGGERATION_RULES: RiskRule[] = [
  {
    pattern: /기적|miracle|miraculous/gi,
    category: "exaggeration",
    severity: "high",
    label_ko: "기적",
    label_en: "miracle/miraculous",
    safer_ko: "뛰어난 포뮬러",
    safer_en: "exceptional formula",
    reason: "FTC prohibits unsubstantiated 'miracle' claims in advertising.",
  },
  {
    pattern: /혁신적\s*(변화|효과)|revolutionary\s*(change|result|effect)/gi,
    category: "exaggeration",
    severity: "medium",
    label_ko: "혁신적 변화",
    label_en: "revolutionary change",
    safer_ko: "눈에 띄는 변화",
    safer_en: "visible improvement",
    reason: "Revolutionary claims require extraordinary substantiation.",
  },
  {
    pattern: /확실히\s*바뀜|definite(ly)?\s*change|dramatic\s*transform/gi,
    category: "exaggeration",
    severity: "medium",
    label_ko: "확실히 바뀜",
    label_en: "definite change / dramatic transformation",
    safer_ko: "변화를 느낄 수 있는",
    safer_en: "you may notice visible changes",
    reason: "Definitive transformation claims need clinical data.",
  },
  {
    pattern: /마법|magic(al)?/gi,
    category: "exaggeration",
    severity: "medium",
    label_ko: "마법",
    label_en: "magic/magical",
    safer_ko: "특별한 케어",
    safer_en: "special care",
    reason: "Magic claims undermine credibility and may violate advertising standards.",
  },
  {
    pattern: /최고의|best\s*in\s*(the\s*)?world|number\s*one|#\s*1/gi,
    category: "exaggeration",
    severity: "low",
    label_ko: "최고의 / 세계 1위",
    label_en: "best in the world / #1",
    safer_ko: "인기 있는",
    safer_en: "popular / top-rated",
    reason: "Superlative claims need substantiation or clear puffery context.",
  },
];

// --- D) Platform-Specific Rules (Amazon / TikTok) ---
const PLATFORM_RULES: RiskRule[] = [
  {
    pattern: /before\s*(?:and|&|\/)\s*after|전후\s*비교|비포\s*(?:앤|&)\s*애프터/gi,
    category: "platform_policy",
    severity: "medium",
    label_ko: "전후 비교",
    label_en: "before & after comparison",
    safer_ko: "사용 후기 / 리뷰",
    safer_en: "user testimonial / review",
    reason: "Amazon restricts before/after images. TikTok has specific guidelines for these claims.",
  },
  {
    pattern: /FDA\s*승인|FDA\s*approved|FDA\s*certified/gi,
    category: "platform_policy",
    severity: "high",
    label_ko: "FDA 승인",
    label_en: "FDA approved/certified",
    safer_ko: "FDA 등록 시설에서 제조",
    safer_en: "manufactured in FDA-registered facility",
    reason: "FDA does not 'approve' cosmetics. This is a commonly flagged claim on Amazon.",
  },
  {
    pattern: /doctor\s*recommended|의사\s*추천|physician\s*approved|dermatologist\s*approved/gi,
    category: "platform_policy",
    severity: "medium",
    label_ko: "의사 추천",
    label_en: "doctor/dermatologist recommended",
    safer_ko: "더마톨로지 테스트 완료",
    safer_en: "dermatologically tested",
    reason: "Professional endorsement claims require documented proof on Amazon/TikTok.",
  },
  {
    pattern: /clinically\s*proven|임상\s*입증|clinical\s*study|임상\s*시험/gi,
    category: "platform_policy",
    severity: "medium",
    label_ko: "임상 입증",
    label_en: "clinically proven",
    safer_ko: "임상 테스트 기반 포뮬러",
    safer_en: "formula based on clinical testing",
    reason: "Clinical proof claims need accessible, valid study data. Often flagged on platforms.",
  },
];

// ============================================
// ALL RULES COMBINED
// ============================================
const ALL_RULES: RiskRule[] = [
  ...MEDICAL_CLAIM_RULES,
  ...ABSOLUTE_CLAIM_RULES,
  ...EXAGGERATION_RULES,
  ...PLATFORM_RULES,
];

// ============================================
// SCAN ENGINE
// ============================================

export function scanTextForRisks(text: string): RiskScanResult {
  const flaggedPhrases: FlaggedPhrase[] = [];
  const saferAlternatives: SaferAlternative[] = [];
  const seen = new Set<string>(); // dedupe overlapping matches

  for (const rule of ALL_RULES) {
    // Reset regex lastIndex for global patterns
    rule.pattern.lastIndex = 0;

    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(text)) !== null) {
      const matchedText = match[0];
      const key = `${rule.category}:${match.index}:${matchedText.toLowerCase()}`;

      if (seen.has(key)) continue;
      seen.add(key);

      flaggedPhrases.push({
        phrase: matchedText,
        category: rule.category,
        severity: rule.severity,
        position: {
          start: match.index,
          end: match.index + matchedText.length,
        },
      });

      // Only add unique safer alternatives
      const altKey = `${rule.label_ko}|${rule.label_en}`;
      if (!seen.has(`alt:${altKey}`)) {
        seen.add(`alt:${altKey}`);
        saferAlternatives.push({
          original: `${rule.label_ko} / ${rule.label_en}`,
          suggested: `${rule.safer_ko} / ${rule.safer_en}`,
          reason: rule.reason,
        });
      }
    }
  }

  // Sort by position
  flaggedPhrases.sort((a, b) => a.position.start - b.position.start);

  // Calculate overall risk
  const highCount = flaggedPhrases.filter((f) => f.severity === "high").length;
  const mediumCount = flaggedPhrases.filter((f) => f.severity === "medium").length;
  const lowCount = flaggedPhrases.filter((f) => f.severity === "low").length;

  let riskLevel: RiskLevel = "low";
  let overallScore = 100;

  if (highCount > 0) {
    riskLevel = "high";
    overallScore = Math.max(0, 100 - highCount * 25 - mediumCount * 10 - lowCount * 5);
  } else if (mediumCount > 0) {
    riskLevel = "medium";
    overallScore = Math.max(20, 100 - mediumCount * 15 - lowCount * 5);
  } else if (lowCount > 0) {
    riskLevel = "low";
    overallScore = Math.max(60, 100 - lowCount * 5);
  }

  return {
    risk_level: riskLevel,
    overall_score: overallScore,
    flagged_phrases: flaggedPhrases,
    safer_alternatives: saferAlternatives,
  };
}

// ============================================
// HELPER: Get summary stats
// ============================================

export function getRiskSummary(result: RiskScanResult) {
  return {
    total_flags: result.flagged_phrases.length,
    high: result.flagged_phrases.filter((f) => f.severity === "high").length,
    medium: result.flagged_phrases.filter((f) => f.severity === "medium").length,
    low: result.flagged_phrases.filter((f) => f.severity === "low").length,
    categories: [
      ...new Set(result.flagged_phrases.map((f) => f.category)),
    ],
  };
}

// ============================================
// HELPER: Highlight flagged text (for UI)
// ============================================

export interface TextSegment {
  text: string;
  flagged: boolean;
  severity?: RiskLevel;
  category?: string;
}

export function getHighlightedSegments(
  text: string,
  flaggedPhrases: FlaggedPhrase[],
): TextSegment[] {
  if (flaggedPhrases.length === 0) {
    return [{ text, flagged: false }];
  }

  const segments: TextSegment[] = [];
  let lastEnd = 0;

  // Sort by position
  const sorted = [...flaggedPhrases].sort(
    (a, b) => a.position.start - b.position.start,
  );

  for (const flag of sorted) {
    // Add non-flagged text before this flag
    if (flag.position.start > lastEnd) {
      segments.push({
        text: text.slice(lastEnd, flag.position.start),
        flagged: false,
      });
    }

    // Add flagged text
    segments.push({
      text: text.slice(flag.position.start, flag.position.end),
      flagged: true,
      severity: flag.severity,
      category: flag.category,
    });

    lastEnd = flag.position.end;
  }

  // Add remaining text
  if (lastEnd < text.length) {
    segments.push({
      text: text.slice(lastEnd),
      flagged: false,
    });
  }

  return segments;
}

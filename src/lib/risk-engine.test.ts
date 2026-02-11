// ============================================
// Risk Engine Test
// Run: npx tsx src/lib/risk-engine.test.ts
// ============================================

import { scanTextForRisks, getRiskSummary, getHighlightedSegments } from "./risk-engine";

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`  ❌ FAIL: ${msg}`);
    process.exitCode = 1;
  } else {
    console.log(`  ✅ PASS: ${msg}`);
  }
}

console.log("\n=== ComplianceOS Risk Engine Tests ===\n");

// ── Test 1: High-risk medical claims (Korean) ──
console.log("Test 1: Korean medical claims");
{
  const result = scanTextForRisks(
    "이 세럼은 아토피 치료에 효과적이며, 여드름 치료와 염증 제거에 탁월합니다."
  );
  assert(result.risk_level === "high", `risk_level should be 'high', got '${result.risk_level}'`);
  assert(result.flagged_phrases.length >= 3, `should flag >=3 phrases, got ${result.flagged_phrases.length}`);
  assert(
    result.flagged_phrases.some((f) => f.category === "medical_claim"),
    "should include medical_claim category"
  );
  assert(result.safer_alternatives.length >= 1, "should have safer alternatives");
  console.log(`  → Score: ${result.overall_score}, Flags: ${result.flagged_phrases.length}`);
}

// ── Test 2: English medical claims ──
console.log("\nTest 2: English medical claims");
{
  const result = scanTextForRisks(
    "This cream cures acne and treats eczema. Clinically proven to heal skin overnight."
  );
  assert(result.risk_level === "high", `risk_level should be 'high', got '${result.risk_level}'`);
  assert(
    result.flagged_phrases.some((f) => f.phrase.toLowerCase().includes("cure")),
    "should flag 'cures'"
  );
  assert(
    result.flagged_phrases.some((f) => f.phrase.toLowerCase().includes("heal")),
    "should flag 'heal'"
  );
  console.log(`  → Score: ${result.overall_score}, Flags: ${result.flagged_phrases.length}`);
}

// ── Test 3: Mixed Korean + English ──
console.log("\nTest 3: Mixed KO+EN text");
{
  const result = scanTextForRisks(
    "100% 효과 보장! This miracle serum is FDA approved. 즉시 효과를 확인하세요."
  );
  assert(result.risk_level === "high", `risk_level should be 'high', got '${result.risk_level}'`);
  assert(
    result.flagged_phrases.some((f) => f.category === "absolute_claim"),
    "should flag absolute claims"
  );
  assert(
    result.flagged_phrases.some((f) => f.category === "exaggeration"),
    "should flag exaggeration (miracle)"
  );
  assert(
    result.flagged_phrases.some((f) => f.category === "platform_policy"),
    "should flag platform policy (FDA approved)"
  );
  console.log(`  → Score: ${result.overall_score}, Flags: ${result.flagged_phrases.length}`);
}

// ── Test 4: Clean text — no flags ──
console.log("\nTest 4: Clean text (should pass)");
{
  const result = scanTextForRisks(
    "부드러운 텍스처의 데일리 모이스처라이저. Lightweight daily moisturizer for all skin types."
  );
  assert(result.risk_level === "low", `risk_level should be 'low', got '${result.risk_level}'`);
  assert(result.flagged_phrases.length === 0, `should have 0 flags, got ${result.flagged_phrases.length}`);
  assert(result.overall_score === 100, `score should be 100, got ${result.overall_score}`);
  console.log(`  → Score: ${result.overall_score}, Flags: ${result.flagged_phrases.length}`);
}

// ── Test 5: Medium-risk text ──
console.log("\nTest 5: Medium-risk text");
{
  const result = scanTextForRisks(
    "이 제품은 혁신적 변화를 가져옵니다. Dermatologist recommended formula. 콜라겐 생성을 촉진합니다."
  );
  const summary = getRiskSummary(result);
  assert(
    result.risk_level === "medium" || result.risk_level === "high",
    `should be medium or high risk, got '${result.risk_level}'`
  );
  assert(summary.medium >= 1, `should have medium flags, got ${summary.medium}`);
  console.log(`  → Score: ${result.overall_score}, High: ${summary.high}, Med: ${summary.medium}, Low: ${summary.low}`);
}

// ── Test 6: Highlighted segments ──
console.log("\nTest 6: Text highlighting");
{
  const text = "이 제품은 치료 효과가 있습니다.";
  const result = scanTextForRisks(text);
  const segments = getHighlightedSegments(text, result.flagged_phrases);
  assert(segments.length >= 2, `should split into segments, got ${segments.length}`);
  assert(
    segments.some((s) => s.flagged && s.severity === "high"),
    "should have a high-severity flagged segment"
  );
  console.log(`  → Segments: ${segments.length}`);
}

// ── Test 7: Safer alternatives populated ──
console.log("\nTest 7: Safer alternatives");
{
  const result = scanTextForRisks("무조건 효과! 기적의 세럼. FDA 승인.");
  assert(result.safer_alternatives.length >= 3, `should have >=3 alternatives, got ${result.safer_alternatives.length}`);
  for (const alt of result.safer_alternatives) {
    assert(alt.original.length > 0, "alternative should have original");
    assert(alt.suggested.length > 0, "alternative should have suggestion");
    assert(alt.reason.length > 0, "alternative should have reason");
  }
  console.log(`  → Alternatives: ${result.safer_alternatives.length}`);
}

// ── Test 8: Before/After platform rule ──
console.log("\nTest 8: Platform-specific rules");
{
  const result = scanTextForRisks("See our before and after results! 전후 비교 사진을 확인하세요.");
  assert(
    result.flagged_phrases.some((f) => f.category === "platform_policy"),
    "should flag before/after as platform policy"
  );
  console.log(`  → Flags: ${result.flagged_phrases.map((f) => f.phrase).join(", ")}`);
}

console.log("\n=== Tests Complete ===\n");

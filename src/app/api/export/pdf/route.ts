// src/app/api/export/pdf/route.ts
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workspaceId, scanId } = await request.json();

  if (!workspaceId || !scanId) {
    return NextResponse.json({ error: "workspaceId and scanId required" }, { status: 400 });
  }

  // Verify membership
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 });
  }

  // Fetch scan
  const { data: scan } = await supabase
    .from("scans")
    .select("*")
    .eq("id", scanId)
    .eq("workspace_id", workspaceId)
    .single();

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  if (!scan.is_full_report_unlocked) {
    return NextResponse.json({ error: "Report not unlocked" }, { status: 403 });
  }

  // Generate HTML report
  const flags = (scan.flags_json ?? scan.flags ?? []) as any[];
  const alternatives = (scan.alternatives_json ?? scan.safer_alternatives ?? []) as any[];
  const rewrites = scan.rewrites as any;
  const platformGuidance = (scan.platform_guidance ?? scan.platformGuidance ?? []) as any[];
  const score = scan.score ?? scan.overall_score ?? 0;
  const riskLevel = scan.risk_level ?? scan.riskLevel ?? "medium";
  const createdAt = new Date(scan.created_at).toLocaleDateString("ko-KR", {
    year: "numeric", month: "long", day: "numeric",
  });

  const flagRows = flags.map((f: any) =>
    `<tr>
      <td><span class="sev-${f.severity}">${(f.severity ?? "").toUpperCase()}</span></td>
      <td>"${escapeHtml(f.phrase)}"</td>
      <td>${escapeHtml(f.category)}</td>
    </tr>`
  ).join("");

  const altRows = alternatives.map((a: any) =>
    `<tr>
      <td class="strike">${escapeHtml(a.original)}</td>
      <td class="green">${escapeHtml(a.suggested)}</td>
      <td>${escapeHtml(a.reason)}</td>
    </tr>`
  ).join("");

  let rewriteSection = "";
  if (rewrites) {
    rewriteSection = `
      <h2>✏️ 컴플라이언스 리라이트</h2>
      <h3>🛡️ Conservative (안전)</h3>
      <div class="rewrite">${escapeHtml(rewrites.conservative)}</div>
      <h3>⚖️ Balanced (균형)</h3>
      <div class="rewrite">${escapeHtml(rewrites.balanced)}</div>
      <h3>🚀 Aggressive (공격적)</h3>
      <div class="rewrite">${escapeHtml(rewrites.aggressive)}</div>
    `;
  }

  let platformSection = "";
  if (platformGuidance.length > 0) {
    platformSection = `<h2>📦 플랫폼별 가이드</h2>` +
      platformGuidance.map((pg: any) => `
        <div class="platform">
          <h3>${pg.icon ?? "📌"} ${escapeHtml(pg.platform)}</h3>
          ${pg.risks?.length ? `<p class="label red">위험</p><ul>${pg.risks.map((r: string) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : ""}
          ${pg.requirements?.length ? `<p class="label amber">필수</p><ul>${pg.requirements.map((r: string) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : ""}
          ${pg.tips?.length ? `<p class="label green">팁</p><ul>${pg.tips.map((t: string) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
        </div>
      `).join("");
  }

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>ComplianceOS Report — ${scanId.slice(0, 8)}</title>
<style>
  body { font-family: -apple-system, "Pretendard", system-ui, sans-serif; color: #1e293b; max-width: 800px; margin: 40px auto; padding: 0 20px; font-size: 13px; line-height: 1.6; }
  h1 { font-size: 20px; border-bottom: 2px solid #4f46e5; padding-bottom: 8px; }
  h2 { font-size: 16px; margin-top: 28px; color: #1e293b; }
  h3 { font-size: 14px; margin-top: 16px; color: #334155; }
  .meta { display: flex; gap: 24px; margin: 12px 0 20px; }
  .meta div { }
  .meta span { font-size: 11px; color: #64748b; display: block; }
  .meta strong { font-size: 18px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 10px; text-align: left; font-size: 12px; }
  th { background: #f8fafc; font-weight: 600; }
  .sev-high { color: #dc2626; background: #fef2f2; padding: 1px 5px; border-radius: 3px; font-size: 10px; font-weight: 700; }
  .sev-medium { color: #d97706; background: #fffbeb; padding: 1px 5px; border-radius: 3px; font-size: 10px; font-weight: 700; }
  .sev-low { color: #16a34a; background: #f0fdf4; padding: 1px 5px; border-radius: 3px; font-size: 10px; font-weight: 700; }
  .strike { text-decoration: line-through; color: #dc2626; }
  .green { color: #16a34a; font-weight: 500; }
  .rewrite { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 8px 0 16px; white-space: pre-wrap; font-size: 12px; }
  .platform { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 8px 0; }
  .label { font-size: 10px; font-weight: 700; text-transform: uppercase; margin: 8px 0 2px; }
  .label.red { color: #dc2626; }
  .label.amber { color: #d97706; }
  .label.green { color: #16a34a; }
  ul { margin: 2px 0 8px 16px; padding: 0; }
  li { font-size: 12px; margin: 2px 0; }
  .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; text-align: center; }
</style>
</head>
<body>
  <h1>ComplianceOS — Risk Scan Report</h1>
  <div class="meta">
    <div><span>리스크 점수</span><strong>${score}</strong></div>
    <div><span>위험 레벨</span><strong class="sev-${riskLevel}">${riskLevel.toUpperCase()}</strong></div>
    <div><span>감지된 위험</span><strong>${flags.length}개</strong></div>
    <div><span>스캔 일시</span><strong>${createdAt}</strong></div>
  </div>

  <h2>🚩 위험 표현</h2>
  <table>
    <thead><tr><th>심각도</th><th>표현</th><th>카테고리</th></tr></thead>
    <tbody>${flagRows || "<tr><td colspan='3'>위험 표현 없음</td></tr>"}</tbody>
  </table>

  <h2>✅ 대체 문구 제안</h2>
  <table>
    <thead><tr><th>원본</th><th>제안</th><th>근거</th></tr></thead>
    <tbody>${altRows || "<tr><td colspan='3'>대체 문구 없음</td></tr>"}</tbody>
  </table>

  ${rewriteSection}
  ${platformSection}

  <div class="footer">
    ComplianceOS — 이 리포트는 자동 생성된 것이며, 법률 자문이 아닙니다.<br>
    Report ID: ${scanId} · Generated: ${new Date().toISOString()}
  </div>
</body>
</html>`;

  // Return as downloadable HTML file (lightweight, no puppeteer needed)
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="ComplianceOS-Report-${scanId.slice(0, 8)}.html"`,
    },
  });
}

function escapeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

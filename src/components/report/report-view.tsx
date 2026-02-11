import { cn, formatDate } from "@/lib/utils";

interface ReportViewProps {
  reportData: any;
  title: string;
  generatedAt: string;
  shareToken?: string;
  isPublic?: boolean;
}

export function ReportView({ reportData, title, generatedAt, shareToken, isPublic }: ReportViewProps) {
  const { product, checklists, suggestions, documents } = reportData;

  // Overall score (average of all checklist scores)
  const scoredChecklists = checklists.filter((cl: any) => cl.risk_score !== null);
  const overallScore = scoredChecklists.length > 0
    ? Math.round(scoredChecklists.reduce((sum: number, cl: any) => sum + cl.risk_score, 0) / scoredChecklists.length)
    : null;

  const totalHigh = checklists.reduce((sum: number, cl: any) => sum + (cl.high_risk_count ?? 0), 0);
  const totalMedium = checklists.reduce((sum: number, cl: any) => sum + (cl.medium_risk_count ?? 0), 0);
  const totalLow = checklists.reduce((sum: number, cl: any) => sum + (cl.low_risk_count ?? 0), 0);

  const riskLevel = overallScore === null ? "미평가" : overallScore >= 80 ? "Low Risk" : overallScore >= 50 ? "Medium Risk" : "High Risk";
  const riskColor = overallScore === null ? "text-slate-500" : overallScore >= 80 ? "text-green-600" : overallScore >= 50 ? "text-amber-600" : "text-red-600";

  const statusLabels: Record<string, string> = {
    draft: "초안", in_review: "검토중", compliant: "적합", flagged: "위험",
  };

  const riskTypeLabels: Record<string, string> = {
    label_claim: "라벨/클레임", platform_policy: "플랫폼 정책", operational: "운영",
  };

  return (
    <div id="report-content" className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
            <span className="text-sm font-bold text-white">C</span>
          </div>
          <span className="text-lg font-bold text-slate-900">ComplianceOS</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">생성일: {formatDate(generatedAt)}</p>
      </div>

      {/* Product Info */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-bold text-slate-900">제품 정보</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoItem label="제품명" value={product.name} />
          <InfoItem label="SKU" value={product.sku ?? "—"} />
          <InfoItem label="카테고리" value={product.category ?? "미분류"} />
          <InfoItem label="상태" value={statusLabels[product.status] ?? product.status} />
          {product.target_channels?.length > 0 && (
            <InfoItem label="판매 채널" value={product.target_channels.join(", ")} />
          )}
        </div>
      </div>

      {/* Overall Score */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-bold text-slate-900">종합 리스크 평가</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="text-center rounded-xl bg-slate-50 p-4">
            <p className={cn("text-4xl font-bold", riskColor)}>
              {overallScore ?? "—"}
            </p>
            <p className="mt-1 text-sm text-slate-500">종합 점수</p>
            <p className={cn("mt-1 text-xs font-bold", riskColor)}>{riskLevel}</p>
          </div>
          <ScoreCard label="High Risk" count={totalHigh} color="red" />
          <ScoreCard label="Medium Risk" count={totalMedium} color="amber" />
          <ScoreCard label="Low Risk" count={totalLow} color="slate" />
        </div>
      </div>

      {/* Checklist Details */}
      {checklists.map((cl: any, idx: number) => (
        <div key={idx} className="rounded-xl border border-slate-200 bg-white p-6 page-break">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">{cl.template_name}</h2>
              <p className="text-xs text-slate-500">
                {riskTypeLabels[cl.risk_type] ?? cl.risk_type}
                {cl.channel && ` · ${cl.channel}`}
              </p>
            </div>
            {cl.risk_score !== null && (
              <span className={cn(
                "rounded-full px-3 py-1 text-sm font-bold",
                cl.risk_score >= 80 ? "bg-green-50 text-green-700" :
                cl.risk_score >= 50 ? "bg-amber-50 text-amber-700" :
                "bg-red-50 text-red-700",
              )}>
                {cl.risk_score}점
              </span>
            )}
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 px-3 py-2 text-left font-semibold">상태</th>
                <th className="border border-slate-200 px-3 py-2 text-left font-semibold">항목</th>
                <th className="border border-slate-200 px-3 py-2 text-left font-semibold">위험도</th>
              </tr>
            </thead>
            <tbody>
              {(cl.results as any[]).map((r: any) => {
                const templateItem = (cl.template_items as any[])?.find((t: any) => t.id === r.item_id);
                return (
                  <tr key={r.item_id}>
                    <td className="border border-slate-200 px-3 py-2 text-center w-16">
                      <span className={cn(
                        "inline-flex rounded px-1.5 py-0.5 text-xs font-bold",
                        r.status === "pass" ? "bg-green-100 text-green-700" :
                        r.status === "fail" ? "bg-red-100 text-red-700" :
                        r.status === "na" ? "bg-slate-100 text-slate-500" :
                        "bg-slate-100 text-slate-400",
                      )}>
                        {r.status === "pass" ? "PASS" : r.status === "fail" ? "FAIL" : r.status === "na" ? "N/A" : "—"}
                      </span>
                    </td>
                    <td className="border border-slate-200 px-3 py-2">
                      <p className="font-medium">{templateItem?.question ?? r.item_id}</p>
                      {r.note && <p className="mt-0.5 text-xs text-slate-500">메모: {r.note}</p>}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 w-20">
                      <span className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase",
                        templateItem?.severity === "high" ? "bg-red-100 text-red-700" :
                        templateItem?.severity === "medium" ? "bg-amber-100 text-amber-700" :
                        "bg-slate-100 text-slate-600",
                      )}>
                        {templateItem?.severity ?? "—"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 page-break">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            ✏️ 수정 권장 문구 ({suggestions.length})
          </h2>
          <div className="space-y-3">
            {suggestions.map((s: any, i: number) => (
              <div key={i} className="rounded-lg bg-slate-50 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700 line-through">
                    {s.original_text}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-700">
                    {s.suggested_text}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{s.reasoning}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Documents */}
      {documents.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900">첨부 문서</h2>
          <div className="space-y-1">
            {documents.map((doc: any) => (
              <div key={doc.id} className="flex items-center gap-2 text-sm text-slate-600">
                <span>📄</span>
                <span>{doc.file_name}</span>
                <span className="text-xs text-slate-400">({doc.doc_type})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-xs leading-relaxed text-amber-800">
          <strong>⚠️ 법적 고지 (Legal Disclaimer):</strong> 본 리포트는 ComplianceOS의 자동화된 체크리스트 기반 분석 결과이며,
          법률 자문이 아닙니다. 이 리포트의 내용은 참고 목적으로만 사용되어야 하며, 법적 효력이 없습니다.
          실제 규제 준수 여부는 반드시 해당 분야의 전문 변호사 또는 컨설턴트와 확인하시기 바랍니다.
          <br /><br />
          This report is generated by ComplianceOS automated checklist analysis and does not constitute legal advice.
          All content is for informational purposes only and has no legal effect. Please consult a qualified attorney
          or regulatory consultant for actual compliance verification.
        </p>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 pt-4 border-t border-slate-100">
        <p>Generated by ComplianceOS · {formatDate(generatedAt)}</p>
        <p className="mt-1">© {new Date().getFullYear()} ComplianceOS Inc. All rights reserved.</p>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}

function ScoreCard({ label, count, color }: { label: string; count: number; color: string }) {
  const colors: Record<string, string> = {
    red: "text-red-600 bg-red-50",
    amber: "text-amber-600 bg-amber-50",
    slate: "text-slate-600 bg-slate-50",
  };
  return (
    <div className={cn("text-center rounded-xl p-4", colors[color])}>
      <p className="text-3xl font-bold">{count}</p>
      <p className="mt-1 text-xs font-medium">{label}</p>
    </div>
  );
}

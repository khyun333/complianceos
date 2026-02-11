"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ReportView } from "@/components/report/report-view";
import { exportToPdf, exportToHtml } from "@/lib/pdf-export";
import { generateReport, toggleReportPublic } from "@/lib/actions/reports";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  report: any;
  workspaceId: string;
  productId: string;
  plan: string;
}

export function ReportClient({ report, workspaceId, productId, plan }: Props) {
  const [isPublic, setIsPublic] = useState(report.is_public);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const isPaid = plan === "pro" || plan === "team";
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/share/${report.share_token}`;

  async function handleRefresh() {
    setRefreshing(true);
    await generateReport(productId, workspaceId);
    setRefreshing(false);
    router.refresh();
  }

  async function handleTogglePublic() {
    const newState = !isPublic;
    const result = await toggleReportPublic(report.id, newState, workspaceId);
    if (result.success) {
      setIsPublic(newState);
    }
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handlePdf() {
    const productName = report.report_data?.product?.name ?? "Report";
    exportToPdf("report-content", `ComplianceOS-${productName}`);
  }

  function handleHtml() {
    const productName = report.report_data?.product?.name ?? "Report";
    exportToHtml("report-content", `ComplianceOS-${productName}`);
  }

  return (
    <div>
      {/* Back + Title */}
      <Link
        href={`/workspaces/${workspaceId}/products/${productId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        제품으로 돌아가기
      </Link>

      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 no-print">
        <h1 className="text-lg font-bold text-slate-900">컴플라이언스 리포트</h1>

        <div className="flex flex-wrap items-center gap-2">
          {/* Refresh */}
          <Button variant="outline" size="sm" onClick={handleRefresh} loading={refreshing}>
            🔄 새로고침
          </Button>

          {/* Share toggle */}
          {isPaid ? (
            <button
              onClick={handleTogglePublic}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition",
                isPublic
                  ? "border-green-300 bg-green-50 text-green-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50",
              )}
            >
              {isPublic ? "🔓 공개 중" : "🔒 비공개"}
            </button>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400">
              🔒 공유 (Pro 이상)
            </span>
          )}

          {/* Copy share link */}
          {isPaid && isPublic && (
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              {copied ? "✓ 복사됨!" : "📋 링크 복사"}
            </Button>
          )}

          {/* PDF */}
          {isPaid ? (
            <div className="flex gap-1">
              <Button variant="outline" size="sm" onClick={handlePdf}>
                📄 PDF
              </Button>
              <Button variant="ghost" size="sm" onClick={handleHtml}>
                💾 HTML
              </Button>
            </div>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400">
              📄 PDF (Pro 이상)
            </span>
          )}
        </div>
      </div>

      {/* Feature gate banner for free users */}
      {!isPaid && (
        <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 no-print">
          <p className="text-sm text-brand-800">
            <strong>Pro 플랜</strong>으로 업그레이드하면 공유 링크, PDF 다운로드, 수정 권장 문구를 사용할 수 있습니다.
          </p>
          <Link
            href={`/workspaces/${workspaceId}/billing`}
            className="mt-2 inline-block rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            업그레이드하기
          </Link>
        </div>
      )}

      {/* Report content */}
      <ReportView
        reportData={report.report_data}
        title={report.title}
        generatedAt={report.created_at}
        shareToken={report.share_token}
        isPublic={isPublic}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileUpload } from "@/components/document/file-upload";
import { cn, fileSizeToString, formatDate } from "@/lib/utils";

interface Props {
  product: any;
  checklists: any[];
  documents: any[];
  workspaceId: string;
}

type Tab = "overview" | "checklists" | "documents";

export function ProductDetailClient({ product, checklists, documents, workspaceId }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const router = useRouter();

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "개요" },
    { id: "checklists", label: "체크리스트", count: checklists.length },
    { id: "documents", label: "문서", count: documents.length },
  ];

  const statusConfig: Record<string, { label: string; cls: string }> = {
    draft: { label: "초안", cls: "bg-slate-100 text-slate-600" },
    in_review: { label: "검토중", cls: "bg-blue-50 text-blue-700" },
    compliant: { label: "적합", cls: "bg-green-50 text-green-700" },
    flagged: { label: "위험", cls: "bg-red-50 text-red-700" },
  };
  const sc = statusConfig[product.status] ?? statusConfig.draft;

  const riskTypeLabels: Record<string, string> = {
    label_claim: "라벨/클레임",
    platform_policy: "플랫폼 정책",
    operational: "운영",
  };

  const docTypeLabels: Record<string, string> = {
    label: "라벨",
    ingredient_list: "성분표",
    marketing_copy: "마케팅 카피",
    other: "기타",
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Link href={`/workspaces/${workspaceId}/products`} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
            제품 목록
          </Link>
          <h1 className="text-xl font-bold text-slate-900">{product.name}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            {product.sku && <span>SKU: {product.sku}</span>}
            {product.category && <span>· {product.category}</span>}
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sc.cls}`}>{sc.label}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-slate-200">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "border-b-2 pb-3 text-sm font-medium transition",
                activeTab === tab.id
                  ? "border-brand-600 text-brand-600"
                  : "border-transparent text-slate-500 hover:text-slate-700",
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-xs">{tab.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Action buttons */}
          <div className="grid gap-3 sm:grid-cols-3">
            <a
              href={`/workspaces/${workspaceId}/products/${product.id}/checklist`}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-card-hover"
            >
              <span className="text-2xl">✓</span>
              <div>
                <p className="font-semibold text-slate-900">체크리스트 점검</p>
                <p className="mt-0.5 text-sm text-slate-500">항목별 Pass/Fail 체크 → 리스크 스코어</p>
              </div>
            </a>
            <a
              href={`/workspaces/${workspaceId}/products/${product.id}/scan`}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-card-hover"
            >
              <span className="text-2xl">🔍</span>
              <div>
                <p className="font-semibold text-slate-900">리스크 스캔</p>
                <p className="mt-0.5 text-sm text-slate-500">마케팅 카피 붙여넣기 → 위험 표현 자동 감지</p>
              </div>
            </a>
            <a
              href={`/workspaces/${workspaceId}/products/${product.id}/report`}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-card-hover"
            >
              <span className="text-2xl">📄</span>
              <div>
                <p className="font-semibold text-slate-900">리포트 보기</p>
                <p className="mt-0.5 text-sm text-slate-500">종합 리포트 · 공유 · PDF 다운로드</p>
              </div>
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">체크리스트</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{checklists.length}종</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">업로드 문서</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{documents.length}개</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">판매 채널</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {product.target_channels?.length > 0 ? product.target_channels.join(", ") : "미설정"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">등록일</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatDate(product.created_at)}</p>
          </div>

          {/* Checklist summary */}
          {checklists.length > 0 && (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 font-semibold text-slate-900">체크리스트 현황</h3>
              <div className="space-y-3">
                {checklists.map((cl: any) => {
                  const template = cl.template as any;
                  const results = cl.results as any[];
                  const total = results.length;
                  const completed = results.filter((r: any) => r.status !== "pending").length;

                  return (
                    <div key={cl.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{template?.name}</p>
                        <p className="text-xs text-slate-500">
                          {riskTypeLabels[template?.risk_type] ?? template?.risk_type}
                          {template?.channel && ` · ${template.channel}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">{completed}/{total} 완료</span>
                        {cl.risk_score !== null && (
                          <span className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-bold",
                            cl.risk_score >= 80 ? "bg-green-50 text-green-700" :
                            cl.risk_score >= 50 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700",
                          )}>
                            {cl.risk_score}점
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {activeTab === "checklists" && (
        <div className="space-y-4">
          {checklists.length === 0 ? (
            <p className="text-sm text-slate-500">체크리스트가 아직 생성되지 않았습니다.</p>
          ) : (
            checklists.map((cl: any) => {
              const template = cl.template as any;
              const results = cl.results as any[];

              return (
                <div key={cl.id} className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">{template?.name}</h3>
                      <p className="text-xs text-slate-500">{riskTypeLabels[template?.risk_type] ?? ""}</p>
                    </div>
                    {cl.risk_score !== null && (
                      <span className={cn(
                        "rounded-full px-3 py-1 text-sm font-bold",
                        cl.risk_score >= 80 ? "bg-green-50 text-green-700" :
                        cl.risk_score >= 50 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700",
                      )}>
                        {cl.risk_score}점
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {results.map((r: any) => (
                      <div key={r.item_id} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-slate-50">
                        <span className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs",
                          r.status === "pass" ? "bg-green-100 text-green-600" :
                          r.status === "fail" ? "bg-red-100 text-red-600" :
                          r.status === "na" ? "bg-slate-100 text-slate-400" :
                          "bg-slate-100 text-slate-400",
                        )}>
                          {r.status === "pass" ? "✓" : r.status === "fail" ? "✗" : r.status === "na" ? "–" : "?"}
                        </span>
                        <span className="text-sm text-slate-700">{r.item_id}</span>
                        <span className={cn(
                          "ml-auto rounded-full px-2 py-0.5 text-xs",
                          r.status === "pending" ? "bg-slate-100 text-slate-500" :
                          r.status === "pass" ? "bg-green-50 text-green-700" :
                          r.status === "fail" ? "bg-red-50 text-red-700" :
                          "bg-slate-100 text-slate-400",
                        )}>
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "documents" && (
        <div className="space-y-6">
          {/* Upload area */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 font-semibold text-slate-900">문서 업로드</h3>
            <FileUpload
              productId={product.id}
              workspaceId={workspaceId}
              onUploadComplete={() => router.refresh()}
            />
          </div>

          {/* Existing documents */}
          {documents.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 font-semibold text-slate-900">업로드된 문서 ({documents.length})</h3>
              <div className="space-y-2">
                {documents.map((doc: any) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">
                        {doc.mime_type?.includes("pdf") ? "📄" : doc.mime_type?.includes("image") ? "🖼️" : "📝"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{doc.file_name}</p>
                        <p className="text-xs text-slate-500">
                          {docTypeLabels[doc.doc_type] ?? doc.doc_type} · {fileSizeToString(doc.file_size_bytes ?? 0)} · {formatDate(doc.created_at)}
                        </p>
                      </div>
                    </div>
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                      className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      보기
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

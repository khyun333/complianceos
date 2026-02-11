import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/ui/index";

interface Props {
  params: { id: string };
}

export default async function ProductsPage({ params }: Props) {
  const supabase = createServerSupabaseClient();

  const { data: products } = await supabase
    .from("products")
    .select("id, name, sku, category, status, target_channels, created_at, checklist_results(id, risk_score)")
    .eq("workspace_id", params.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">제품 (SKU)</h1>
          <p className="mt-1 text-sm text-slate-500">제품을 등록하면 체크리스트가 자동으로 생성됩니다</p>
        </div>
        <Link href={`/workspaces/${params.id}/products/new`} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
          + 새 제품
        </Link>
      </div>

      {!products || products.length === 0 ? (
        <EmptyState
          icon={<span className="text-4xl">📦</span>}
          title="아직 제품이 없습니다"
          description="첫 번째 SKU를 등록하면 체크리스트가 자동으로 생성됩니다"
          action={
            <Link href={`/workspaces/${params.id}/products/new`} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              제품 등록하기
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const results = product.checklist_results as any[];
            const scored = results?.filter((r: any) => r.risk_score !== null) ?? [];
            const avgScore = scored.length > 0 ? Math.round(scored.reduce((s: number, r: any) => s + r.risk_score, 0) / scored.length) : null;

            const statusConfig: Record<string, { label: string; cls: string }> = {
              draft: { label: "초안", cls: "bg-slate-100 text-slate-600" },
              in_review: { label: "검토중", cls: "bg-blue-50 text-blue-700" },
              compliant: { label: "적합", cls: "bg-green-50 text-green-700" },
              flagged: { label: "위험", cls: "bg-red-50 text-red-700" },
            };
            const sc = statusConfig[product.status] ?? statusConfig.draft;

            return (
              <Link key={product.id} href={`/workspaces/${params.id}/products/${product.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-card-hover">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-lg">🧴</div>
                  <div>
                    <p className="font-semibold text-slate-900">{product.name}</p>
                    <p className="text-sm text-slate-500">
                      {product.sku && `SKU: ${product.sku} · `}{product.category ?? "미분류"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {avgScore !== null && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${avgScore >= 80 ? "bg-green-50 text-green-700" : avgScore >= 50 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`}>
                      {avgScore}점
                    </span>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sc.cls}`}>{sc.label}</span>
                  <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

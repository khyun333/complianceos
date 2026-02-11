import { createServerSupabaseClient } from "@/lib/supabase/server";
import Link from "next/link";

interface Props {
  params: { id: string };
}

export default async function WorkspaceDashboardPage({ params }: Props) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .single();

  const { count: productCount } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", params.id);

  const { data: recentProducts } = await supabase
    .from("products")
    .select("id, name, status, created_at")
    .eq("workspace_id", params.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("workspace_id", params.id)
    .single();

  const userName = profile?.full_name ?? "User";

  return (
    <div>
      {/* Welcome */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-slate-900">
          안녕하세요, {userName}님
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          컴플라이언스 현황을 확인하세요
        </p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="등록된 제품" value={productCount ?? 0} icon="📦" />
        <StatCard
          label="현재 플랜"
          value={(subscription?.plan ?? "free").toUpperCase()}
          icon="💳"
        />
        <StatCard label="체크리스트 템플릿" value="4종" icon="✓" />
      </div>

      {/* Quick Actions */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          빠른 시작
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={`/workspaces/${params.id}/products/new`}
            className="flex items-start gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/50"
          >
            <span className="mt-0.5 text-xl">➕</span>
            <div>
              <p className="font-medium text-slate-900">제품 등록하기</p>
              <p className="text-sm text-slate-500">
                SKU를 등록하고 체크리스트를 받으세요
              </p>
            </div>
          </Link>
          <Link
            href={`/workspaces/${params.id}/products`}
            className="flex items-start gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/50"
          >
            <span className="mt-0.5 text-xl">📋</span>
            <div>
              <p className="font-medium text-slate-900">제품 목록 보기</p>
              <p className="text-sm text-slate-500">
                등록된 제품의 리스크 현황 확인
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Products */}
      {recentProducts && recentProducts.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 text-base font-semibold text-slate-900">
            최근 제품
          </h3>
          <div className="space-y-2">
            {recentProducts.map((p) => (
              <Link
                key={p.id}
                href={`/workspaces/${params.id}/products/${p.id}`}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 transition hover:bg-slate-50"
              >
                <span className="text-sm font-medium text-slate-900">
                  {p.name}
                </span>
                <StatusBadge status={p.status} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <p className="text-xs text-amber-700">
          ⚠️ ComplianceOS는 법률 자문 서비스가 아닙니다. 모든 체크리스트와
          리포트는 참고 목적이며 법적 효력이 없습니다.
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string;
  icon: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <span className="text-2xl">{icon}</span>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    draft: { label: "초안", className: "bg-slate-100 text-slate-600" },
    in_review: { label: "검토중", className: "bg-blue-50 text-blue-700" },
    compliant: { label: "적합", className: "bg-green-50 text-green-700" },
    flagged: { label: "위험", className: "bg-red-50 text-red-700" },
  };
  const c = config[status] ?? config.draft;
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${c.className}`}
    >
      {c.label}
    </span>
  );
}

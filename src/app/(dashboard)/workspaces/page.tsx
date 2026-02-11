import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function WorkspacesPage() {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select(
      `
      role,
      workspace:workspaces (
        id,
        name,
        slug,
        industry,
        created_at
      )
    `,
    )
    .eq("user_id", user.id);

  if (!memberships || memberships.length === 0) {
    redirect("/onboarding");
  }

  // If single workspace, redirect directly
  if (memberships.length === 1) {
    const ws = memberships[0].workspace as any;
    redirect(`/workspaces/${ws.id}`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">워크스페이스</h1>
            <p className="mt-1 text-sm text-slate-500">
              관리할 워크스페이스를 선택하세요
            </p>
          </div>
          <Link
            href="/onboarding"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            + 새 워크스페이스
          </Link>
        </div>

        <div className="space-y-3">
          {memberships.map((m) => {
            const ws = m.workspace as any;
            const industryLabels: Record<string, string> = {
              "k-beauty": "K-Beauty",
              "f-and-b": "F&B",
              functional: "기능성",
              pet: "펫",
              other: "기타",
            };

            return (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-card-hover"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 font-bold">
                    {ws.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{ws.name}</p>
                    <p className="text-sm text-slate-500">
                      {industryLabels[ws.industry] ?? ws.industry} ·{" "}
                      <span className="capitalize">{m.role}</span>
                    </p>
                  </div>
                </div>
                <svg
                  className="h-5 w-5 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/index";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("k-beauty");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    // Idempotent check: if user already has a workspace, redirect
    const { data: existingMemberships } = await (supabase
      .from("workspace_members") as any)
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1);

    if (existingMemberships && existingMemberships.length > 0) {
      router.push(`/workspaces/${existingMemberships[0].workspace_id}`);
      router.refresh();
      return;
    }

    // Generate slug
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9가-힣]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) +
      "-" +
      Math.random().toString(36).slice(2, 6);

    // Create workspace
    const { data: workspace, error: wsError } = await (supabase
      .from("workspaces") as any)
      .insert({
        name,
        slug,
        industry,
        created_by: user.id,
      })
      .select()
      .single();

    if (wsError) {
      setError(wsError.message);
      setLoading(false);
      return;
    }

    // Add as owner
    const { error: memberError } = await (supabase
      .from("workspace_members") as any)
      .insert({
        workspace_id: workspace.id,
        user_id: user.id,
        role: "owner",
      });

    if (memberError) {
      setError(memberError.message);
      setLoading(false);
      return;
    }

    // Create free subscription (UPSERT for safety)
    await (supabase.from("subscriptions") as any).upsert(
      {
        workspace_id: workspace.id,
        plan: "free",
        status: "active",
      },
      { onConflict: "workspace_id" },
    );

    router.push(`/workspaces/${workspace.id}`);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
            <span className="text-lg font-bold text-white">C</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            워크스페이스 만들기
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            회사 또는 브랜드 이름을 입력하세요
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-card">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="회사/브랜드명"
              type="text"
              placeholder="예: 아모레퍼시픽, COSRX"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />

            <Select
              label="산업"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              options={[
                { value: "k-beauty", label: "K-Beauty / 퍼스널케어" },
                { value: "f-and-b", label: "F&B / 식음료" },
                { value: "functional", label: "기능성 식품" },
                { value: "pet", label: "펫" },
                { value: "other", label: "기타" },
              ]}
            />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={loading}
            >
              시작하기
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          워크스페이스는 나중에 설정에서 변경할 수 있습니다
        </p>
      </div>
    </div>
  );
}

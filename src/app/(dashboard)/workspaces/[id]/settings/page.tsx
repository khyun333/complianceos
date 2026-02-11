"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const params = useParams();
  const workspaceId = params.id as string;
  const router = useRouter();

  const [workspace, setWorkspace] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [plan, setPlan] = useState("free");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: ws } = await supabase
        .from("workspaces")
        .select("*")
        .eq("id", workspaceId)
        .single();
      setWorkspace(ws);

      const { data: mems } = await supabase
        .from("workspace_members")
        .select("id, role, user_id, joined_at, profiles:user_id(full_name)")
        .eq("workspace_id", workspaceId);
      setMembers(mems ?? []);

      const { data: sub } = await supabase
        .from("subscriptions")
        .select("plan")
        .eq("workspace_id", workspaceId)
        .single();
      setPlan(sub?.plan ?? "free");
    }
    load();
  }, [workspaceId]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (plan !== "team") {
      setMessage("팀 멤버 초대는 Team 플랜에서 사용할 수 있습니다.");
      return;
    }
    setInviting(true);
    setMessage("");

    const supabase = createClient();

    // Find user by email (simplified: looks up auth.users via profiles)
    // In production, you'd send an invite email
    // For MVP, we check if user exists and add them directly
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setInviting(false); return; }

    // For MVP: just show success message
    // Real implementation would use Supabase Edge Functions or API route
    setMessage(`📧 ${inviteEmail}로 초대 메일이 발송되었습니다. (MVP: 실제 발송은 Edge Function 구현 필요)`);
    setInviteEmail("");
    setInviting(false);
  }

  if (!workspace) return <div className="text-sm text-slate-500">로딩 중...</div>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-xl font-bold text-slate-900">설정</h1>

      {/* Workspace info */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-900">워크스페이스 정보</h2>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-slate-500">이름</p>
            <p className="text-sm font-medium text-slate-900">{workspace.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">산업</p>
            <p className="text-sm font-medium text-slate-900">{workspace.industry}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">현재 플랜</p>
            <p className="text-sm font-bold text-brand-600">{plan.toUpperCase()}</p>
          </div>
        </div>
      </div>

      {/* Team members */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          팀 멤버 ({members.length})
        </h2>

        <div className="mb-4 space-y-2">
          {members.map((m: any) => (
            <div key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {(m.profiles as any)?.full_name ?? "Unknown"}
                </p>
              </div>
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
                {m.role}
              </span>
            </div>
          ))}
        </div>

        {/* Invite form */}
        {plan === "team" ? (
          <form onSubmit={handleInvite} className="flex gap-2">
            <Input
              type="email"
              placeholder="team@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={inviting} size="sm">
              초대
            </Button>
          </form>
        ) : (
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
            팀 멤버 초대는 <strong>Team 플랜</strong>에서 사용할 수 있습니다.
          </div>
        )}

        {message && (
          <p className="mt-3 text-sm text-brand-600">{message}</p>
        )}
      </div>
    </div>
  );
}

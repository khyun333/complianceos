import { redirect, notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

interface WorkspaceShellProps {
  workspaceId: string;
  title: string;
  children: React.ReactNode;
}

export async function WorkspaceShell({
  workspaceId,
  title,
  children,
}: WorkspaceShellProps) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [wsResult, memberResult, profileResult] = await Promise.all([
    supabase.from("workspaces").select("*").eq("id", workspaceId).single(),
    supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .single(),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
  ]);

  if (!wsResult.data || !memberResult.data) notFound();

  const userName = profileResult.data?.full_name ?? user.email ?? "User";

  return (
    <div className="flex h-screen">
      <Sidebar
        workspaceId={workspaceId}
        workspaceName={wsResult.data.name}
        userEmail={user.email ?? ""}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header title={title} userName={userName} />
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MemberRole } from "@/types";

interface WorkspaceContext {
  id: string;
  name: string;
  slug: string;
  industry: string;
  role: MemberRole;
}

export function useWorkspace(workspaceId: string) {
  const [workspace, setWorkspace] = useState<WorkspaceContext | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const [wsResult, memberResult] = await Promise.all([
        supabase
          .from("workspaces")
          .select("id, name, slug, industry")
          .eq("id", workspaceId)
          .single(),
        supabase
          .from("workspace_members")
          .select("role")
          .eq("workspace_id", workspaceId)
          .eq("user_id", user.id)
          .single(),
      ]);

      if (wsResult.data && memberResult.data) {
        setWorkspace({
          ...wsResult.data,
          role: memberResult.data.role as MemberRole,
        });
      }

      setLoading(false);
    }

    load();
  }, [workspaceId]);

  return { workspace, loading };
}

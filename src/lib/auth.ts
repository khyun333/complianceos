"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// ============================================
// SIGN UP — email/password
// ============================================
export async function signUp(formData: FormData) {
  const supabase = createServerSupabaseClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Supabase auto-confirms in dev or if email confirm is off
  // Try to sign in immediately
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    // Email confirmation required
    return { success: true, message: "이메일을 확인해 주세요." };
  }

  redirect("/onboarding");
}

// ============================================
// SIGN IN — email/password
// ============================================
export async function signIn(formData: FormData) {
  const supabase = createServerSupabaseClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  // Check if user has a workspace
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: memberships } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1);

    if (!memberships || memberships.length === 0) {
      redirect("/onboarding");
    }
  }

  redirect("/workspaces");
}

// ============================================
// SIGN IN WITH OAUTH (Google)
// ============================================
export async function signInWithGoogle() {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.url) {
    redirect(data.url);
  }
}

// ============================================
// SIGN OUT
// ============================================
export async function signOut() {
  const supabase = createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ============================================
// CREATE WORKSPACE (onboarding)
// ============================================
export async function createWorkspace(formData: FormData) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const name = formData.get("workspaceName") as string;
  const industry = (formData.get("industry") as string) || "k-beauty";

  // Generate slug from name
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    + "-" + Math.random().toString(36).slice(2, 6);

  // Create workspace
  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .insert({
      name,
      slug,
      industry,
      created_by: user.id,
    })
    .select()
    .single();

  if (wsError) {
    return { error: wsError.message };
  }

  // Add user as owner
  const { error: memberError } = await supabase
    .from("workspace_members")
    .insert({
      workspace_id: workspace.id,
      user_id: user.id,
      role: "owner",
    });

  if (memberError) {
    return { error: memberError.message };
  }

  // Create free subscription
  await supabase.from("subscriptions").insert({
    workspace_id: workspace.id,
    plan: "free",
    status: "active",
  });

  revalidatePath("/workspaces");
  redirect(`/workspaces/${workspace.id}`);
}

// ============================================
// GET CURRENT USER + WORKSPACE CONTEXT
// ============================================
export async function getCurrentUser() {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return { ...user, profile };
}

export async function getUserWorkspaces() {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data } = await supabase
    .from("workspace_members")
    .select(
      `
      role,
      workspace:workspaces (
        id,
        name,
        slug,
        industry,
        logo_url,
        created_at
      )
    `,
    )
    .eq("user_id", user.id);

  return data ?? [];
}

export async function getWorkspaceById(id: string) {
  const supabase = createServerSupabaseClient();

  const { data } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", id)
    .single();

  return data;
}

export async function getWorkspaceMemberRole(workspaceId: string) {
  const supabase = createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .single();

  return data?.role ?? null;
}

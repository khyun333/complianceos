// src/hooks/useAuth.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

interface Toast {
  id: number;
  type: "success" | "error" | "info";
  message: string;
}

let toastId = 0;

export function useAuth() {
  const [auth, setAuth] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });
  const [toasts, setToasts] = useState<Toast[]>([]);

  const supabase = createClient();

  const addToast = useCallback((type: Toast["type"], message: string) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuth({
        user: session?.user ?? null,
        session,
        loading: false,
      });
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth({
        user: session?.user ?? null,
        session,
        loading: false,
      });

      if (_event === "SIGNED_IN") {
        addToast("success", "로그인 성공!");
      } else if (_event === "SIGNED_OUT") {
        addToast("info", "로그아웃되었습니다.");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Magic link (OTP)
  const signInWithOtp = useCallback(
    async (email: string) => {
      if (!email || !email.includes("@")) {
        addToast("error", "올바른 이메일을 입력하세요.");
        return { error: "Invalid email" };
      }

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        addToast("error", `이메일 발송 실패: ${error.message}`);
        return { error: error.message };
      }

      addToast("success", `${email}로 매직 링크를 보냈습니다. 메일을 확인하세요!`);
      return { error: null };
    },
    [supabase, addToast],
  );

  // Google OAuth
  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      addToast("error", `Google 로그인 실패: ${error.message}`);
    }
  }, [supabase, addToast]);

  // Sign out
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      addToast("error", `로그아웃 실패: ${error.message}`);
    }
  }, [supabase, addToast]);

  return {
    user: auth.user,
    session: auth.session,
    loading: auth.loading,
    isLoggedIn: !!auth.user,
    signInWithOtp,
    signInWithGoogle,
    signOut,
    toasts,
    addToast,
    removeToast,
  };
}

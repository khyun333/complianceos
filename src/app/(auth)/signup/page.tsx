"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (password.length < 6) {
      setError("비밀번호는 6자 이상이어야 합니다.");
      setLoading(false);
      return;
    }

    const supabase = createClient();

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });

    if (signUpError) {
      setError(
        signUpError.message === "User already registered"
          ? "이미 가입된 이메일입니다."
          : signUpError.message,
      );
      setLoading(false);
      return;
    }

    // Try immediate sign in (works if email confirmation is disabled)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      // Email confirmation is required
      setEmailSent(true);
      setLoading(false);
      return;
    }

    // Success — go to app (middleware routes to onboarding if no workspace)
    router.push("/app");
    router.refresh();
  }

  if (emailSent) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-card text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
          <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-slate-900">이메일을 확인해 주세요</h1>
        <p className="mt-2 text-sm text-slate-500">
          <strong>{email}</strong>로 확인 링크를 보냈습니다.
          <br />
          링크를 클릭하면 가입이 완료됩니다.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          로그인 페이지로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-card">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900">무료 가입</h1>
        <p className="mt-1 text-sm text-slate-500">
          30초면 시작할 수 있습니다
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="이름"
          type="text"
          placeholder="홍길동"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          autoComplete="name"
        />

        <Input
          label="이메일"
          type="email"
          placeholder="name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />

        <Input
          label="비밀번호"
          type="password"
          placeholder="6자 이상"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
          hint="6자 이상 입력해 주세요"
        />

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          가입하기
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-slate-400">
        가입 시{" "}
        <Link href="/terms" className="underline hover:text-slate-600">
          이용약관
        </Link>
        과{" "}
        <Link href="/privacy" className="underline hover:text-slate-600">
          개인정보처리방침
        </Link>
        에 동의하게 됩니다.
      </p>

      <p className="mt-6 text-center text-sm text-slate-500">
        이미 계정이 있으신가요?{" "}
        <Link
          href="/login"
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          로그인
        </Link>
      </p>
    </div>
  );
}

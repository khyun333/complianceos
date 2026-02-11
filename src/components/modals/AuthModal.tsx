// src/components/modals/AuthModal.tsx
"use client";

import { useState } from "react";
import { useAppAuth } from "@/components/providers/AuthProvider";

interface ModalProps {
  open: boolean;
  onClose: () => void;
}

// ============================================
// AUTH MODAL — Magic Link + Google OAuth
// ============================================
export function AuthModal({ open, onClose }: ModalProps) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { signInWithOtp, signInWithGoogle } = useAppAuth();

  if (!open) return null;

  const handleOtp = async () => {
    setSending(true);
    const result = await signInWithOtp(email);
    setSending(false);
    if (!result.error) {
      setSent(true);
    }
  };

  const handleGoogle = () => {
    signInWithGoogle();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(12,15,26,.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "90%",
          maxWidth: 420,
          background: "#fff",
          borderRadius: 18,
          padding: 32,
          boxShadow: "0 20px 60px rgba(12,15,26,.25)",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "none",
            border: "none",
            fontSize: 20,
            color: "#8d96aa",
            cursor: "pointer",
          }}
        >
          ✕
        </button>

        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: "linear-gradient(135deg,#3b6fdf,#5b8def)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 700,
              color: "#fff",
              margin: "0 auto 12px",
            }}
          >
            C
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>
            ComplianceOS 시작하기
          </h2>
          <p style={{ fontSize: 14, color: "#646d84", marginBottom: 16 }}>
            이메일로 시작. 30초면 됩니다.
          </p>
        </div>

        {sent ? (
          <div
            style={{
              textAlign: "center",
              padding: 24,
              borderRadius: 12,
              background: "#f0fdf4",
              border: "1px solid #dcfce7",
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 8 }}>📧</div>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
              메일을 확인하세요!
            </h3>
            <p style={{ fontSize: 13, color: "#646d84" }}>
              <strong>{email}</strong>로 매직 링크를 보냈습니다.
              <br />
              링크를 클릭하면 자동으로 로그인됩니다.
            </p>
          </div>
        ) : (
          <>
            <label
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 4,
              }}
            >
              이메일
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleOtp()}
              placeholder="name@company.com"
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 9,
                border: "1.5px solid #c1c8d6",
                fontSize: 14,
                fontFamily: "inherit",
                marginBottom: 12,
                outline: "none",
              }}
            />
            <button
              onClick={handleOtp}
              disabled={sending}
              style={{
                width: "100%",
                padding: 13,
                borderRadius: 10,
                background: "#2557c7",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                border: "none",
                cursor: sending ? "not-allowed" : "pointer",
                opacity: sending ? 0.6 : 1,
              }}
            >
              {sending ? "발송 중..." : "매직 링크 보내기"}
            </button>

            <div
              style={{
                textAlign: "center",
                margin: "16px 0",
                fontSize: 12,
                color: "#8d96aa",
              }}
            >
              또는
            </div>

            <button
              onClick={handleGoogle}
              style={{
                width: "100%",
                padding: 13,
                borderRadius: 10,
                background: "#fff",
                color: "#0c0f1a",
                fontSize: 14,
                fontWeight: 700,
                border: "1.5px solid #c1c8d6",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path
                  d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
                  fill="#4285F4"
                />
                <path
                  d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"
                  fill="#34A853"
                />
                <path
                  d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
                  fill="#FBBC05"
                />
                <path
                  d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
                  fill="#EA4335"
                />
              </svg>
              Google로 계속하기
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ============================================
// PAYWALL MODAL — Shows why to upgrade + Checkout button
// ============================================
export function PaywallModal({
  open,
  onClose,
  context,
}: ModalProps & { context?: string }) {
  const { isLoggedIn, isPro, startCheckout, addToast } = useAppAuth();
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleCheckout = async (planId: "pro" | "team") => {
    if (!isLoggedIn) {
      addToast("error", "먼저 로그인하세요.");
      onClose();
      return;
    }
    if (isPro) {
      addToast("info", "이미 Pro 구독 중입니다!");
      onClose();
      return;
    }

    setLoading(true);
    const result = await startCheckout(planId);
    setLoading(false);

    if (result.error) {
      addToast("error", `결제 실패: ${result.error}`);
    }
    // On success, user is redirected to Stripe Checkout
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(12,15,26,.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "90%",
          maxWidth: 520,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 18,
          padding: 32,
          boxShadow: "0 20px 60px rgba(12,15,26,.25)",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "none",
            border: "none",
            fontSize: 20,
            color: "#8d96aa",
            cursor: "pointer",
          }}
        >
          ✕
        </button>

        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>⚡</div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>Pro로 업그레이드</h2>
          <p style={{ fontSize: 14, color: "#646d84", marginBottom: 20 }}>
            {context || "스캔 결과를 저장하고, PDF로, 팀과 공유하세요."}
          </p>
          <div style={{ margin: "20px 0" }}>
            <span
              style={{
                fontFamily: "'Instrument Serif',Georgia,serif",
                fontSize: 48,
                fontWeight: 700,
                color: "#2557c7",
              }}
            >
              $49
            </span>
            <span style={{ fontSize: 16, color: "#646d84" }}>/월</span>
          </div>

          <div
            style={{
              textAlign: "left",
              maxWidth: 300,
              margin: "0 auto 24px",
            }}
          >
            {[
              "스캔 무제한",
              "PDF 리포트",
              "저장 + 공유 링크",
              "자동 리라이트 10개",
              "프로젝트 5개",
              "Client 브리프",
            ].map((f, i) => (
              <div
                key={i}
                style={{ padding: "4px 0", fontSize: 13, color: "#475069" }}
              >
                ✓ {f}
              </div>
            ))}
          </div>

          {/* CTA Buttons — these actually trigger Stripe Checkout */}
          <div style={{ display: "grid", gap: 10 }}>
            <button
              onClick={() => handleCheckout("pro")}
              disabled={loading}
              style={{
                padding: "14px 18px",
                borderRadius: 10,
                border: "1.5px solid #5b8def",
                background: "#eff5ff",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
                textAlign: "left",
              }}
            >
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>
                ⚡ {loading ? "결제 페이지 이동 중..." : "지금 잠금 해제 — $49/월"}
              </h4>
              <p style={{ fontSize: 12, color: "#646d84" }}>
                Stripe 결제 페이지로 이동합니다. 7일 환불 보장.
              </p>
            </button>

            <button
              onClick={() => handleCheckout("team")}
              disabled={loading}
              style={{
                padding: "14px 18px",
                borderRadius: 10,
                border: "1.5px solid #dde1ea",
                background: "#fff",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
                textAlign: "left",
              }}
            >
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>
                🏢 Team — $149/월
              </h4>
              <p style={{ fontSize: 12, color: "#646d84" }}>
                팀 5명 + 프로젝트 무제한 + 감사 로그
              </p>
            </button>
          </div>

          {!isLoggedIn && (
            <p
              style={{
                fontSize: 12,
                color: "#8d96aa",
                marginTop: 16,
              }}
            >
              결제하려면 먼저 로그인이 필요합니다.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

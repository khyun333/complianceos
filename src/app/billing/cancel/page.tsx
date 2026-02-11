// src/app/billing/cancel/page.tsx
"use client";

export default function BillingCancelPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f7f8fb",
        fontFamily: "'Outfit','Noto Sans KR',sans-serif",
      }}
    >
      <div
        style={{
          textAlign: "center",
          padding: 48,
          borderRadius: 18,
          background: "#fff",
          border: "1px solid #dde1ea",
          maxWidth: 420,
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>↩️</div>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>
          결제가 취소되었습니다
        </h1>
        <p style={{ fontSize: 14, color: "#646d84", lineHeight: 1.6 }}>
          결제를 진행하지 않으셨습니다. 언제든 다시 시도할 수 있습니다.
        </p>
        <a
          href="/"
          style={{
            display: "inline-block",
            marginTop: 20,
            padding: "12px 28px",
            borderRadius: 10,
            background: "#2557c7",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          메인으로 돌아가기
        </a>
      </div>
    </div>
  );
}

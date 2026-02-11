// src/app/billing/success/page.tsx
"use client";

import { useEffect } from "react";

export default function BillingSuccessPage() {
  useEffect(() => {
    // Redirect to home after 3 seconds
    const timer = setTimeout(() => {
      window.location.href = "/";
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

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
        <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>
          Pro 업그레이드 완료!
        </h1>
        <p style={{ fontSize: 14, color: "#646d84", lineHeight: 1.6 }}>
          결제가 완료되었습니다. 이제 PDF 다운로드, 저장, 공유, 자동 리라이트를
          사용할 수 있습니다.
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#8d96aa",
            marginTop: 16,
          }}
        >
          3초 후 메인 페이지로 이동합니다...
        </p>
      </div>
    </div>
  );
}

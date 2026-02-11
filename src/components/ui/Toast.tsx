// src/components/ui/Toast.tsx
"use client";

interface Toast {
  id: number;
  type: "success" | "error" | "info";
  message: string;
}

const COLORS = {
  success: { bg: "#f0fdf4", border: "#dcfce7", text: "#16a34a", icon: "✓" },
  error: { bg: "#fef2f2", border: "#fee2e2", text: "#dc2626", icon: "✕" },
  info: { bg: "#eff5ff", border: "#dbe8ff", text: "#2557c7", icon: "ℹ" },
};

export function ToastContainer({
  toasts,
  onRemove,
}: {
  toasts: Toast[];
  onRemove: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 72,
        right: 20,
        zIndex: 300,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 400,
      }}
    >
      {toasts.map((t) => {
        const c = COLORS[t.type];
        return (
          <div
            key={t.id}
            onClick={() => onRemove(t.id)}
            style={{
              padding: "12px 16px",
              borderRadius: 10,
              background: c.bg,
              border: `1px solid ${c.border}`,
              color: c.text,
              fontSize: 13,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,.08)",
              animation: "slideIn .2s ease",
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: c.text,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {c.icon}
            </span>
            {t.message}
          </div>
        );
      })}
      <style>{`@keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}`}</style>
    </div>
  );
}

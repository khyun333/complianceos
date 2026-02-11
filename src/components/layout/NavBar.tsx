// src/components/layout/NavBar.tsx
"use client";

import { useState } from "react";
import { useAppAuth } from "@/components/providers/AuthProvider";
import { AuthModal, PaywallModal } from "@/components/modals/AuthModal";

interface NavBarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export function NavBar({ activePage, onNavigate }: NavBarProps) {
  const { user, isLoggedIn, isPro, plan, signOut } = useAppAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);

  return (
    <>
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "#0c0f1a",
          borderBottom: "1px solid rgba(255,255,255,.06)",
        }}
      >
        <div
          style={{
            maxWidth: 1220,
            margin: "0 auto",
            padding: "0 28px",
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo */}
          <div
            onClick={() => onNavigate("landing")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "#fff",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: "linear-gradient(135deg,#3b6fdf,#5b8def)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                fontWeight: 700,
                color: "#fff",
              }}
            >
              C
            </div>
            <span style={{ fontWeight: 700, fontSize: 15 }}>ComplianceOS</span>
          </div>

          {/* Center links */}
          <div style={{ display: "flex", gap: 4 }}>
            {[
              { label: "Scanner", page: "scanner" },
              { label: "Launch Workflow", page: "workflow" },
              { label: "Pricing", page: "pricing" },
            ].map((item) => (
              <button
                key={item.page}
                onClick={() =>
                  item.page === "pricing"
                    ? document
                        .getElementById("pricing")
                        ?.scrollIntoView({ behavior: "smooth" })
                    : onNavigate(item.page)
                }
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  color: activePage === item.page ? "#fff" : "#8d96aa",
                  background:
                    activePage === item.page
                      ? "rgba(255,255,255,.07)"
                      : "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Right — Auth state */}
          <div
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            {isLoggedIn ? (
              <>
                {/* Plan badge */}
                {isPro && (
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: 100,
                      fontSize: 11,
                      fontWeight: 700,
                      background: "rgba(59,111,223,.2)",
                      color: "#5b8def",
                    }}
                  >
                    {plan.toUpperCase()}
                  </span>
                )}

                {/* User email */}
                <span
                  style={{
                    fontSize: 12,
                    color: "#8d96aa",
                    maxWidth: 160,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {user?.email}
                </span>

                {/* Upgrade button (if free) */}
                {!isPro && (
                  <button
                    onClick={() => setPaywallOpen(true)}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#fbbf24",
                      background: "rgba(251,191,36,.1)",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    ⚡ Pro
                  </button>
                )}

                {/* Sign out */}
                <button
                  onClick={signOut}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#646d84",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                  }}
                >
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setAuthOpen(true)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#c1c8d6",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                  }}
                >
                  Sign in
                </button>
                <button
                  onClick={() => setAuthOpen(true)}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 9,
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#fff",
                    background: "#2557c7",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  Start free trial
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <PaywallModal open={paywallOpen} onClose={() => setPaywallOpen(false)} />
    </>
  );
}

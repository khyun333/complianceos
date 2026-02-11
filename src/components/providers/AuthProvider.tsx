// src/components/providers/AuthProvider.tsx
"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { ToastContainer } from "@/components/ui/Toast";

interface AuthContextType {
  // Auth
  user: ReturnType<typeof useAuth>["user"];
  isLoggedIn: boolean;
  loading: boolean;
  signInWithOtp: ReturnType<typeof useAuth>["signInWithOtp"];
  signInWithGoogle: ReturnType<typeof useAuth>["signInWithGoogle"];
  signOut: ReturnType<typeof useAuth>["signOut"];
  addToast: ReturnType<typeof useAuth>["addToast"];
  // Subscription
  isPro: boolean;
  isTeam: boolean;
  plan: string;
  canScan: boolean;
  canSaveToDB: boolean;
  canExportPdf: boolean;
  canShareLink: boolean;
  canAutoRewrite: boolean;
  canAuditLog: boolean;
  scansRemaining: number;
  recordScan: () => void;
  startCheckout: (planId: "pro" | "team") => Promise<{ error: string | null }>;
  openPortal: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const sub = useSubscription(auth.user);

  const value: AuthContextType = {
    user: auth.user,
    isLoggedIn: auth.isLoggedIn,
    loading: auth.loading,
    signInWithOtp: auth.signInWithOtp,
    signInWithGoogle: auth.signInWithGoogle,
    signOut: auth.signOut,
    addToast: auth.addToast,
    isPro: sub.isPro,
    isTeam: sub.isTeam,
    plan: sub.plan,
    canScan: sub.canScan,
    canSaveToDB: sub.canSaveToDB,
    canExportPdf: sub.canExportPdf,
    canShareLink: sub.canShareLink,
    canAutoRewrite: sub.canAutoRewrite,
    canAuditLog: sub.canAuditLog,
    scansRemaining: sub.scansRemaining,
    recordScan: sub.recordScan,
    startCheckout: sub.startCheckout,
    openPortal: sub.openPortal,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <ToastContainer toasts={auth.toasts} onRemove={auth.removeToast} />
    </AuthContext.Provider>
  );
}

export function useAppAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAppAuth must be used within AuthProvider");
  return ctx;
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function calculateRiskScore(
  results: Array<{ status: string; severity?: string }>,
): number {
  if (results.length === 0) return 0;

  const weights = { high: 3, medium: 2, low: 1 };
  let totalWeight = 0;
  let passedWeight = 0;

  for (const r of results) {
    if (r.status === "na") continue;
    const w = weights[(r.severity as keyof typeof weights) ?? "low"] ?? 1;
    totalWeight += w;
    if (r.status === "pass") passedWeight += w;
  }

  if (totalWeight === 0) return 100;
  return Math.round((passedWeight / totalWeight) * 100);
}

export function getRiskLevel(score: number): "low" | "medium" | "high" {
  if (score >= 80) return "low";
  if (score >= 50) return "medium";
  return "high";
}

export function generateShareToken(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

export function fileSizeToString(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ACCEPTED_FILE_TYPES = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
  "text/plain": [".txt"],
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

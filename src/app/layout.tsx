import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ComplianceOS — US Market Compliance for Korean Brands",
    template: "%s | ComplianceOS",
  },
  description:
    "Reduce regulatory, platform policy, and labeling risks for Korean brands entering the US market. Checklists, document review, and risk reports.",
  keywords: [
    "compliance",
    "K-beauty",
    "FDA",
    "Amazon compliance",
    "US market entry",
    "Korean brands",
  ],
  openGraph: {
    title: "ComplianceOS",
    description: "US Market Compliance for Korean Brands",
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: "ComplianceOS",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen font-sans antialiased">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}

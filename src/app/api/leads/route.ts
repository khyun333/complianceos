// src/app/api/leads/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json();

  const { name, email, company, package: pkg, message } = body;

  if (!name || !email) {
    return NextResponse.json(
      { error: "이름과 이메일은 필수입니다." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  const { error } = await admin.from("lead_contacts").insert({
    name,
    email,
    company: company || null,
    package: pkg || null,
    message: message || null,
    source: "pricing_page",
  });

  if (error) {
    console.error("Failed to save lead:", error.message);
    return NextResponse.json(
      { error: "저장 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

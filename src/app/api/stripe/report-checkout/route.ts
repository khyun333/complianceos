// src/app/api/stripe/report-checkout/route.ts
// DEPRECATED — use /api/checkout/report-unlock instead

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Moved to /api/checkout/report-unlock" },
    { status: 410 },
  );
}

import { NextResponse } from "next/server";
import { updateChecklistItem } from "@/lib/actions/checklists";

export async function POST(request: Request) {
  const body = await request.json();

  const result = await updateChecklistItem(
    body.checklistResultId,
    body.itemId,
    body.status,
    body.note || "",
    body.workspaceId,
    body.productId,
  );

  return NextResponse.json(result);
}

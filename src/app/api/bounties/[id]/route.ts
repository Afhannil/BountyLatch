import { NextRequest, NextResponse } from "next/server";
import { loadStore } from "@/lib/bountyStore";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = loadStore();
  const bounty = store.bounties.find(
    (b) => b.id.toUpperCase() === id.trim().toUpperCase()
  );
  if (!bounty) {
    return NextResponse.json({ error: "Bounty not found." }, { status: 404 });
  }
  return NextResponse.json({ bounty });
}

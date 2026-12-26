import { NextResponse } from "next/server";
import { getPrimusConfigStatus } from "@/lib/primusServer";

export async function GET() {
  return NextResponse.json(getPrimusConfigStatus());
}

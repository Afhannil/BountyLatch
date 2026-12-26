import { NextRequest, NextResponse } from "next/server";
import { getPrimusConfigStatus, signPrimusRequestServer } from "@/lib/primusServer";

export async function POST(req: NextRequest) {
  try {
    const cfg = getPrimusConfigStatus();
    if (!cfg.configured) {
      return NextResponse.json(
        {
          error:
            "Primus server credentials are not configured yet. Add PRIMUS_APP_ID and PRIMUS_APP_SECRET to enable live signing.",
        },
        { status: 503 }
      );
    }

    let body: { signParams?: string };
    try {
      body = (await req.json()) as { signParams?: string };
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const signParams = typeof body?.signParams === "string" ? body.signParams.trim() : "";
    if (!signParams) {
      return NextResponse.json(
        { error: "Missing signParams payload." },
        { status: 400 }
      );
    }

    const signResult = await signPrimusRequestServer(signParams);
    return NextResponse.json({ signResult });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to sign Primus request." },
      { status: 500 }
    );
  }
}

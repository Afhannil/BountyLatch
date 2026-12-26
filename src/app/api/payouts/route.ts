import { NextRequest, NextResponse } from "next/server";
import { computeBountyMetrics, loadStore } from "@/lib/bountyStore";

export async function GET(req: NextRequest) {
  const store = loadStore();
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const header =
      "bountyId,status,platform,repoSlug,artifactRef,severity,rewardUsdc,contributorAddress,artifactNullifier";
    const rows = store.bounties.map((b) =>
      [
        b.id,
        b.status,
        b.platformName,
        b.repoSlug,
        b.artifactRef,
        b.severity,
        b.rewardUsdc,
        b.receipt?.contributorAddress || "",
        b.receipt?.artifactNullifier || "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );

    return new NextResponse([header, ...rows].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="bountylatch-payout-ledger.csv"',
      },
    });
  }

  return NextResponse.json({
    metrics: computeBountyMetrics(store),
    nullifiers: store.usedNullifiers,
    bounties: store.bounties,
  });
}

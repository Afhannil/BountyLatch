import { NextRequest, NextResponse } from "next/server";
import { getAddress } from "ethers";
import {
  PLATFORM_META,
  computeBountyMetrics,
  hashArtifactRef,
  hashRepoSlug,
  loadStore,
  saveStore,
} from "@/lib/bountyStore";
import { getPrimusConfigStatus } from "@/lib/primusServer";
import type { BountyPlatformId, BountyRecord, BountySeverityId } from "@/lib/types";

export async function GET() {
  const store = loadStore();
  return NextResponse.json({
    metrics: computeBountyMetrics(store),
    bounties: store.bounties,
  });
}

export async function POST(req: NextRequest) {
  try {
    let body: {
      title?: string;
      sponsorName?: string;
      sponsorAddress?: string;
      platform?: BountyPlatformId;
      repoSlug?: string;
      artifactRef?: string;
      severity?: BountySeverityId;
      rewardUsdc?: number;
      settlementToken?: "USDC" | "USDT";
      expiryDays?: number;
      summary?: string;
    };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const title = (body.title || "").trim();
    if (title.length < 6 || title.length > 140) {
      return NextResponse.json(
        { error: "Enter a clear bounty title between 6 and 140 characters." },
        { status: 400 }
      );
    }

    const sponsorRaw = (body.sponsorAddress || "").trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(sponsorRaw)) {
      return NextResponse.json(
        { error: "Enter a valid 42 character EVM sponsor wallet address." },
        { status: 400 }
      );
    }

    const platform =
      body.platform && PLATFORM_META[body.platform] ? body.platform : "github";
    const meta = PLATFORM_META[platform];
    const repoSlug = (body.repoSlug || "").trim();
    const artifactRef = (body.artifactRef || "").trim().toUpperCase();
    if (
      repoSlug.length < 3 ||
      repoSlug.length > 100 ||
      artifactRef.length < 2 ||
      artifactRef.length > 40
    ) {
      return NextResponse.json(
        { error: "Provide both repository or program slug and PR or issue reference." },
        { status: 400 }
      );
    }

    const rewardUsdc = Math.round(Number(body.rewardUsdc));
    if (!Number.isFinite(rewardUsdc) || rewardUsdc < 100 || rewardUsdc > 1_000_000) {
      return NextResponse.json(
        { error: "Escrowed reward must be between 100 and 1,000,000 USDC." },
        { status: 400 }
      );
    }

    const severityList: BountySeverityId[] = ["CRITICAL", "HIGH", "MEDIUM", "CORE"];
    const severity =
      body.severity && severityList.includes(body.severity) ? body.severity : "HIGH";
    const expiryDays = Math.min(90, Math.max(7, Number(body.expiryDays) || 30));
    const store = loadStore();
    const numericId = store.nextNumericId++;
    const id = `BL${numericId}`;
    const now = Date.now();
    const sponsorAddress = getAddress(sponsorRaw.toLowerCase());
    const sponsorName = (body.sponsorName || "").trim() || "Protocol Treasury";
    const token = body.settlementToken === "USDT" ? "USDT" : "USDC";

    const record: BountyRecord = {
      id,
      numericId,
      title,
      sponsorName,
      sponsorAddress,
      platform,
      platformName: meta.name,
      repoSlug,
      artifactRef,
      requiredState: meta.requiredState,
      severity,
      rewardUsdc,
      settlementToken: token,
      repoHash: hashRepoSlug(platform, repoSlug),
      artifactHash: hashArtifactRef(repoSlug, artifactRef),
      templateId: getPrimusConfigStatus().defaultBountyTemplateId,
      expiryTimestamp: Math.floor(now / 1000) + expiryDays * 86400,
      status: "OPEN",
      createdAt: now,
      updatedAt: now,
      summary:
        (body.summary || "").trim() ||
        `${rewardUsdc.toLocaleString("en-US")} ${token} locked in Base escrow for ${meta.name} ${artifactRef} on ${repoSlug}. Prove ${meta.requiredState} via Primus zkTLS to claim instantly.`,
      timeline: [
        {
          id: `ev${numericId}a`,
          at: now,
          title: `${rewardUsdc.toLocaleString("en-US")} ${token} Escrowed in BountyLatchVault`,
          detail: `Sponsor funded ${meta.name} bounty against ${repoSlug} ${artifactRef}.`,
          actor: sponsorName,
        },
      ],
      receipt: null,
    };

    store.bounties.unshift(record);
    saveStore(store);

    return NextResponse.json({ bounty: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not fund bounty." },
      { status: 500 }
    );
  }
}

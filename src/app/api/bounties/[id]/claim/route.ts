import { NextRequest, NextResponse } from "next/server";
import {
  computeArtifactNullifier,
  loadStore,
  maskContributorHandle,
  saveStore,
  signBountyReceipt,
} from "@/lib/bountyStore";
import {
  OFFICIAL_PRIMUS_ATTESTOR,
  normalizeAddressSafe,
  verifyPrimusAttestationSignature,
} from "@/lib/primusServer";
import type { BountyPayoutReceipt, PrimusAttestation } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    let body: {
      attestation?: PrimusAttestation;
      contributorAddress?: string;
      allowSimulation?: boolean;
    };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const store = loadStore();
    const bounty = store.bounties.find(
      (b) => b.id.toUpperCase() === id.trim().toUpperCase()
    );
    if (!bounty) {
      return NextResponse.json({ error: "Bounty not found." }, { status: 404 });
    }
    if (bounty.status !== "OPEN") {
      return NextResponse.json(
        { error: "This escrowed bounty has already been settled." },
        { status: 409 }
      );
    }
    if (Math.floor(Date.now() / 1000) > bounty.expiryTimestamp) {
      return NextResponse.json(
        { error: "This escrowed bounty has expired and can only be refunded by the sponsor." },
        { status: 422 }
      );
    }

    const att = body.attestation;
    if (!att || !att.recipient || !att.data) {
      return NextResponse.json(
        { error: "Missing Primus zkTLS merge or resolution attestation payload." },
        { status: 400 }
      );
    }

    let recipientNorm: string;
    try {
      recipientNorm = normalizeAddressSafe(att.recipient);
    } catch {
      return NextResponse.json({ error: "Invalid contributor wallet address." }, { status: 400 });
    }

    if (body.contributorAddress) {
      let claimedCaller: string;
      try {
        claimedCaller = normalizeAddressSafe(body.contributorAddress);
      } catch {
        return NextResponse.json({ error: "Invalid caller wallet address." }, { status: 400 });
      }
      if (claimedCaller.toLowerCase() !== recipientNorm.toLowerCase()) {
        return NextResponse.json(
          { error: "Attestation recipient does not match the connected contributor wallet." },
          { status: 403 }
        );
      }
    }

    if (recipientNorm.toLowerCase() === bounty.sponsorAddress.toLowerCase()) {
      return NextResponse.json(
        { error: "Sponsor wallet cannot self claim its own active escrow bounty." },
        { status: 403 }
      );
    }

    const rawTs = Number(att.timestamp);
    if (!Number.isFinite(rawTs) || rawTs <= 0) {
      return NextResponse.json(
        { error: "Missing or invalid attestation timestamp." },
        { status: 422 }
      );
    }
    const tsMs = rawTs > 1e12 ? rawTs : rawTs * 1000;
    const nowMs = Date.now();
    if (nowMs - tsMs > 15 * 60 * 1000) {
      return NextResponse.json(
        { error: "Attestation expired. Proofs must be submitted within 15 minutes." },
        { status: 422 }
      );
    }
    if (tsMs > nowMs + 2 * 60 * 1000) {
      return NextResponse.json(
        { error: "Attestation timestamp cannot be in the future." },
        { status: 422 }
      );
    }

    const allowSim = Boolean(body.allowSimulation);
    let attestorAddress = OFFICIAL_PRIMUS_ATTESTOR;
    if (!allowSim) {
      const check = verifyPrimusAttestationSignature(att);
      if (!check.valid || !check.recoveredAddress) {
        return NextResponse.json(
          { error: check.reason || "Invalid Primus attestor ECDSA signature." },
          { status: 422 }
        );
      }
      attestorAddress = check.recoveredAddress;
    }

    let parsedData: Record<string, unknown> = {};
    try {
      parsedData = JSON.parse(att.data) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Attestation data is not valid JSON." },
        { status: 422 }
      );
    }

    const verifiedState = String(parsedData.artifactState || parsedData.state || "")
      .trim()
      .toUpperCase();
    const attestedRef = String(parsedData.artifactRef || "")
      .trim()
      .toUpperCase();
    const attestedRepo = String(parsedData.repoSlug || "")
      .trim()
      .toLowerCase();
    const authorHandle = String(parsedData.authorHandle || "contributor").trim();

    if (verifiedState !== bounty.requiredState) {
      return NextResponse.json(
        {
          error: `Attested status "${verifiedState || "UNKNOWN"}" does not match required payout condition "${bounty.requiredState}".`,
        },
        { status: 422 }
      );
    }

    if (!attestedRef || attestedRef !== bounty.artifactRef.toUpperCase()) {
      return NextResponse.json(
        {
          error: `Attested reference "${attestedRef || "MISSING"}" does not match escrowed target "${bounty.artifactRef}".`,
        },
        { status: 422 }
      );
    }

    if (attestedRepo && attestedRepo !== bounty.repoSlug.trim().toLowerCase()) {
      return NextResponse.json(
        {
          error: `Attested repository "${attestedRepo}" does not match escrowed repository "${bounty.repoSlug}".`,
        },
        { status: 422 }
      );
    }

    const artifactNullifier = computeArtifactNullifier({
      platform: bounty.platform,
      repoSlug: bounty.repoSlug,
      artifactRef: bounty.artifactRef,
      bountyNumericId: bounty.numericId,
    });

    if (store.usedNullifiers.includes(artifactNullifier)) {
      return NextResponse.json(
        {
          code: "NULLIFIER_USED",
          error: "Replay blocked: this merged PR or bug report nullifier was already claimed.",
        },
        { status: 409 }
      );
    }

    const now = Date.now();
    const receiptBase: Omit<BountyPayoutReceipt, "receiptSignature"> = {
      receiptId: `BLR${bounty.numericId}`,
      bountyId: bounty.id,
      contributorAddress: recipientNorm,
      contributorHandleMasked: maskContributorHandle(authorHandle),
      platform: bounty.platform,
      repoSlug: bounty.repoSlug,
      artifactRef: bounty.artifactRef,
      verifiedState,
      rewardUsdc: bounty.rewardUsdc,
      artifactNullifier,
      attestorAddress,
      claimedAt: now,
      mode: allowSim ? "simulation" : "live",
      conditionSummary: `${bounty.platformName} ${bounty.artifactRef} verified ${verifiedState} on ${bounty.repoSlug}`,
    };

    const receipt: BountyPayoutReceipt = {
      ...receiptBase,
      receiptSignature: signBountyReceipt(receiptBase),
    };

    store.usedNullifiers.unshift(artifactNullifier);
    bounty.status = "PAID";
    bounty.updatedAt = now;
    bounty.receipt = receipt;
    bounty.timeline.push({
      id: `ev${bounty.numericId}paid${now}`,
      at: now,
      title: `${bounty.rewardUsdc.toLocaleString("en-US")} ${bounty.settlementToken} Released via Primus zkTLS`,
      detail: `Verified ${bounty.platformName} ${bounty.artifactRef} status ${verifiedState} and burned artifact nullifier.`,
      actor: maskContributorHandle(authorHandle),
    });

    saveStore(store);
    return NextResponse.json({ bounty, receipt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify bounty claim." },
      { status: 500 }
    );
  }
}

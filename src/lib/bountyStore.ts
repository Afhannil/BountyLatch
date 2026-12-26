import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { getAddress, solidityPackedKeccak256 } from "ethers";
import type {
  BountyPayoutReceipt,
  BountyPlatformId,
  BountyRecord,
} from "./types";

interface StoreShape {
  bounties: BountyRecord[];
  usedNullifiers: string[];
  nextNumericId: number;
}

export const PLATFORM_META: Record<
  BountyPlatformId,
  {
    name: string;
    category: string;
    requiredState: "MERGED" | "RESOLVED" | "COMPLETED";
    sampleUrlPrefix: string;
    triggerLabel: string;
  }
> = {
  github: {
    name: "GitHub",
    category: "Open Source Pull Requests",
    requiredState: "MERGED",
    sampleUrlPrefix: "https://api.github.com/repos",
    triggerLabel: "PR Merged on Main",
  },
  hackerone: {
    name: "HackerOne",
    category: "Security Vulnerability Reports",
    requiredState: "RESOLVED",
    sampleUrlPrefix: "https://api.hackerone.com/v1/reports",
    triggerLabel: "Report Triaged & Resolved",
  },
  gitlab: {
    name: "GitLab",
    category: "Enterprise Merge Requests",
    requiredState: "MERGED",
    sampleUrlPrefix: "https://gitlab.com/api/v4/projects",
    triggerLabel: "MR Merged to Release",
  },
  linear: {
    name: "Linear",
    category: "Protocol Engineering Issues",
    requiredState: "COMPLETED",
    sampleUrlPrefix: "https://api.linear.app/graphql",
    triggerLabel: "Milestone Marked Done",
  },
  bugcrowd: {
    name: "Bugcrowd",
    category: "Smart Contract Audits",
    requiredState: "RESOLVED",
    sampleUrlPrefix: "https://api.bugcrowd.com/submissions",
    triggerLabel: "Finding Accepted",
  },
};

export function maskContributorHandle(raw: string): string {
  const s = (raw || "").trim().replace(/^@/, "");
  if (s.length <= 4) return "@dev***";
  return `@${s.slice(0, 2)}***${s.slice(-2)}`;
}

export function hashRepoSlug(platform: BountyPlatformId, repoSlug: string): string {
  return solidityPackedKeccak256(
    ["string", "string"],
    [platform.toLowerCase(), repoSlug.trim().toLowerCase()]
  );
}

export function hashArtifactRef(repoSlug: string, artifactRef: string): string {
  return solidityPackedKeccak256(
    ["string", "string"],
    [repoSlug.trim().toLowerCase(), artifactRef.trim().toUpperCase()]
  );
}

export function computeArtifactNullifier(params: {
  platform: BountyPlatformId;
  repoSlug: string;
  artifactRef: string;
  bountyNumericId: number;
}): string {
  return solidityPackedKeccak256(
    ["string", "string", "string", "uint256"],
    [
      params.platform.toLowerCase(),
      params.repoSlug.trim().toLowerCase(),
      params.artifactRef.trim().toUpperCase(),
      BigInt(params.bountyNumericId),
    ]
  );
}

export function signBountyReceipt(
  payload: Omit<BountyPayoutReceipt, "receiptSignature">
): string {
  const secret =
    process.env.BOUNTYLATCH_RECEIPT_SECRET || "bountylatch-local-preview-hmac-key";
  return crypto
    .createHmac("sha256", secret)
    .update(JSON.stringify(payload))
    .digest("hex");
}

function buildInitialStore(): StoreShape {
  const now = Date.now();
  const future30d = Math.floor(now / 1000) + 86400 * 30;
  const future45d = Math.floor(now / 1000) + 86400 * 45;

  const sp1 = getAddress("0x31a9c4b2e87d1042f65a9c8e1204b77d5c1e8901");
  const sp2 = getAddress("0x58e0f12b7c34a90184d2e6c5a109f34b87c21055");
  const sp3 = getAddress("0x92c4d7a1b508f32e61c9a0d47e82b51f30a6c742");
  const c5 = getAddress("0x64b1a92c8d30f4e719c25b8a40e71d9c3f802a14");
  const c6 = getAddress("0x89d2e5c1a40b73f926e14c8d50a3f7b29c410e63");

  const nf5 = computeArtifactNullifier({
    platform: "github",
    repoSlug: "velox/bridgeCore",
    artifactRef: "PR482",
    bountyNumericId: 9005,
  });

  const nf6 = computeArtifactNullifier({
    platform: "bugcrowd",
    repoSlug: "aether/vaultAudit",
    artifactRef: "BC714",
    bountyNumericId: 9006,
  });

  const rc5Base: Omit<BountyPayoutReceipt, "receiptSignature"> = {
    receiptId: "BLR9005",
    bountyId: "BL9005",
    contributorAddress: c5,
    contributorHandleMasked: maskContributorHandle("nadiacodes"),
    platform: "github",
    repoSlug: "velox/bridgeCore",
    artifactRef: "PR482",
    verifiedState: "MERGED",
    rewardUsdc: 2400,
    artifactNullifier: nf5,
    attestorAddress: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
    claimedAt: now - 3600_000 * 6,
    mode: "simulation",
    conditionSummary: "GitHub PR482 verified MERGED on velox/bridgeCore",
  };

  const rc6Base: Omit<BountyPayoutReceipt, "receiptSignature"> = {
    receiptId: "BLR9006",
    bountyId: "BL9006",
    contributorAddress: c6,
    contributorHandleMasked: maskContributorHandle("zeroaudit"),
    platform: "bugcrowd",
    repoSlug: "aether/vaultAudit",
    artifactRef: "BC714",
    verifiedState: "RESOLVED",
    rewardUsdc: 4500,
    artifactNullifier: nf6,
    attestorAddress: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
    claimedAt: now - 3600_000 * 14,
    mode: "simulation",
    conditionSummary: "Bugcrowd BC714 verified RESOLVED on aether/vaultAudit",
  };

  const bounties: BountyRecord[] = [
    {
      id: "BL9001",
      numericId: 9001,
      title: "Implement EIP712 batch signature verifier in Rust SDK",
      sponsorName: "Kinetix Protocol DAO",
      sponsorAddress: sp1,
      platform: "github",
      platformName: "GitHub",
      repoSlug: "kinetix/verifierSdk",
      artifactRef: "PR914",
      requiredState: "MERGED",
      severity: "HIGH",
      rewardUsdc: 3200,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("github", "kinetix/verifierSdk"),
      artifactHash: hashArtifactRef("kinetix/verifierSdk", "PR914"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future30d,
      status: "OPEN",
      createdAt: now - 3600_000 * 5,
      updatedAt: now - 3600_000 * 2,
      summary:
        "Funds are locked in Base escrow. Submit a Primus zkTLS attestation proving GitHub PR914 merged into main to release 3,200 USDC directly to your contributor wallet.",
      timeline: [
        {
          id: "ev9001a",
          at: now - 3600_000 * 5,
          title: "3,200 USDC Escrowed in BountyLatchVault",
          detail: "Sponsor funded GitHub bounty against hashed repo kinetix/verifierSdk and PR914.",
          actor: "Kinetix Protocol DAO",
        },
        {
          id: "ev9001b",
          at: now - 3600_000 * 2,
          title: "Merge Checks Passing on Main",
          detail: "Awaiting contributor Primus zkTLS proof of merged pull request state.",
          actor: "Bounty Monitor",
        },
      ],
      receipt: null,
    },
    {
      id: "BL9002",
      numericId: 9002,
      title: "Patch reentrancy edge case in multi hop router",
      sponsorName: "Meridian DeFi Security",
      sponsorAddress: sp2,
      platform: "hackerone",
      platformName: "HackerOne",
      repoSlug: "meridian/routerSec",
      artifactRef: "H18824",
      requiredState: "RESOLVED",
      severity: "CRITICAL",
      rewardUsdc: 6500,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("hackerone", "meridian/routerSec"),
      artifactHash: hashArtifactRef("meridian/routerSec", "H18824"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future45d,
      status: "OPEN",
      createdAt: now - 3600_000 * 9,
      updatedAt: now - 3600_000 * 9,
      summary:
        "Critical severity whitehat bounty escrowed on Base. Prove HackerOne report H18824 resolved status privately without revealing raw vulnerability logs.",
      timeline: [
        {
          id: "ev9002a",
          at: now - 3600_000 * 9,
          title: "6,500 USDC Critical Security Escrow Funded",
          detail: "Locked critical reward for verified HackerOne resolution on H18824.",
          actor: "Meridian DeFi Security",
        },
      ],
      receipt: null,
    },
    {
      id: "BL9003",
      numericId: 9003,
      title: "Optimize Merkle proof calldata packing for Base L2",
      sponsorName: "Helios Rollup Core",
      sponsorAddress: sp3,
      platform: "gitlab",
      platformName: "GitLab",
      repoSlug: "helios/rollupCore",
      artifactRef: "MR318",
      requiredState: "MERGED",
      severity: "CORE",
      rewardUsdc: 1850,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("gitlab", "helios/rollupCore"),
      artifactHash: hashArtifactRef("helios/rollupCore", "MR318"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future30d,
      status: "OPEN",
      createdAt: now - 3600_000 * 11,
      updatedAt: now - 3600_000 * 11,
      summary:
        "Reduce L2 settlement calldata overhead by 22 percent. Verify GitLab MR318 merge status via Primus zkTLS for instant automated USDC settlement.",
      timeline: [
        {
          id: "ev9003a",
          at: now - 3600_000 * 11,
          title: "1,850 USDC GitLab Merge Bounty Active",
          detail: "Bound GitLab project helios/rollupCore MR318 into escrow vault.",
          actor: "Helios Rollup Core",
        },
      ],
      receipt: null,
    },
    {
      id: "BL9004",
      numericId: 9004,
      title: "Ship automated circuit witness benchmark suite",
      sponsorName: "Prism ZK Foundation",
      sponsorAddress: sp1,
      platform: "linear",
      platformName: "Linear",
      repoSlug: "prism/zkBench",
      artifactRef: "LIN409",
      requiredState: "COMPLETED",
      severity: "MEDIUM",
      rewardUsdc: 1400,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("linear", "prism/zkBench"),
      artifactHash: hashArtifactRef("prism/zkBench", "LIN409"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future30d,
      status: "OPEN",
      createdAt: now - 3600_000 * 15,
      updatedAt: now - 3600_000 * 15,
      summary:
        "Deliver deterministic browser witness benchmarks. Attest Linear issue LIN409 completed status via Primus zkTLS to collect instant USDC.",
      timeline: [
        {
          id: "ev9004a",
          at: now - 3600_000 * 15,
          title: "1,400 USDC Engineering Milestone Funded",
          detail: "Escrow bound to Linear task LIN409 completion attestation.",
          actor: "Prism ZK Foundation",
        },
      ],
      receipt: null,
    },
    {
      id: "BL9005",
      numericId: 9005,
      title: "Add zero copy ABI decoder for cross chain receipts",
      sponsorName: "Velox Labs",
      sponsorAddress: sp2,
      platform: "github",
      platformName: "GitHub",
      repoSlug: "velox/bridgeCore",
      artifactRef: "PR482",
      requiredState: "MERGED",
      severity: "HIGH",
      rewardUsdc: 2400,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("github", "velox/bridgeCore"),
      artifactHash: hashArtifactRef("velox/bridgeCore", "PR482"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future30d,
      status: "PAID",
      createdAt: now - 3600_000 * 24,
      updatedAt: now - 3600_000 * 6,
      summary:
        "Verified merged GitHub PR482 via Primus zkTLS. 2,400 USDC disbursed automatically and artifact nullifier permanently burned.",
      timeline: [
        {
          id: "ev9005a",
          at: now - 3600_000 * 24,
          title: "2,400 USDC Bounty Escrowed",
          detail: "Funded open source GitHub bounty for velox/bridgeCore PR482.",
          actor: "Velox Labs",
        },
        {
          id: "ev9005b",
          at: now - 3600_000 * 6,
          title: "zkTLS Merge Proof Verified & Paid",
          detail: "Burned artifact nullifier and released 2,400 USDC directly to contributor.",
          actor: "BountyLatch Verifier",
        },
      ],
      receipt: {
        ...rc5Base,
        receiptSignature: signBountyReceipt(rc5Base),
      },
    },
    {
      id: "BL9006",
      numericId: 9006,
      title: "Resolve flash loan accounting rounding bug",
      sponsorName: "Aether Treasury",
      sponsorAddress: sp3,
      platform: "bugcrowd",
      platformName: "Bugcrowd",
      repoSlug: "aether/vaultAudit",
      artifactRef: "BC714",
      requiredState: "RESOLVED",
      severity: "CRITICAL",
      rewardUsdc: 4500,
      settlementToken: "USDC",
      repoHash: hashRepoSlug("bugcrowd", "aether/vaultAudit"),
      artifactHash: hashArtifactRef("aether/vaultAudit", "BC714"),
      templateId: "369e1db8-47c9-4dc6-85b5-037cd02d3383",
      expiryTimestamp: future45d,
      status: "PAID",
      createdAt: now - 3600_000 * 32,
      updatedAt: now - 3600_000 * 14,
      summary:
        "Verified resolved Bugcrowd security submission BC714. 4,500 USDC released automatically with zero disclosure of private exploit code.",
      timeline: [
        {
          id: "ev9006a",
          at: now - 3600_000 * 32,
          title: "4,500 USDC Audit Bounty Escrowed",
          detail: "Locked Bugcrowd payout for submission BC714.",
          actor: "Aether Treasury",
        },
        {
          id: "ev9006b",
          at: now - 3600_000 * 14,
          title: "zkTLS Resolution Verified & Paid",
          detail: "Released 4,500 USDC and burned Bugcrowd submission nullifier.",
          actor: "BountyLatch Verifier",
        },
      ],
      receipt: {
        ...rc6Base,
        receiptSignature: signBountyReceipt(rc6Base),
      },
    },
  ];

  return {
    bounties,
    usedNullifiers: [nf5, nf6],
    nextNumericId: 9007,
  };
}

const DATA_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "bountylatch-store.json")
  : path.join(process.cwd(), ".data", "bountylatch-store.json");

let cachedStore: StoreShape | null = null;
let cachedMtime = 0;

function persistStore(store: StoreShape) {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
    cachedMtime = fs.statSync(DATA_FILE).mtimeMs;
  } catch {}
}

export function loadStore(): StoreShape {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const mtime = fs.statSync(DATA_FILE).mtimeMs;
      if (!cachedStore || mtime > cachedMtime) {
        const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as StoreShape;
        if (Array.isArray(parsed.bounties)) {
          cachedStore = parsed;
          cachedMtime = mtime;
          return cachedStore;
        }
      }
      if (cachedStore) return cachedStore;
    }
  } catch {}

  if (!cachedStore) {
    cachedStore = buildInitialStore();
    persistStore(cachedStore);
  }
  return cachedStore;
}

export function saveStore(store: StoreShape) {
  cachedStore = store;
  persistStore(store);
}

export function computeBountyMetrics(store: StoreShape) {
  const openList = store.bounties.filter((b) => b.status === "OPEN");
  const paidList = store.bounties.filter((b) => b.status === "PAID");
  const totalEscrowedUsdc = openList.reduce((s, b) => s + b.rewardUsdc, 0);
  const totalPaidUsdc = paidList.reduce((s, b) => s + b.rewardUsdc, 0);

  return {
    totalBounties: store.bounties.length,
    openCount: openList.length,
    paidCount: paidList.length,
    totalEscrowedUsdc,
    totalPaidUsdc,
    burnedNullifiers: store.usedNullifiers.length,
  };
}

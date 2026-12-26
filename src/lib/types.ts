export type BountyPlatformId =
  | "github"
  | "gitlab"
  | "hackerone"
  | "linear"
  | "bugcrowd";

export type BountySeverityId = "CRITICAL" | "HIGH" | "MEDIUM" | "CORE";

export type BountyStatusId = "OPEN" | "PAID" | "EXPIRED";

export interface PrimusAttestation {
  recipient: string;
  request: {
    url: string;
    header: string;
    method: string;
    body: string;
  };
  reponseResolve: Array<{
    keyName: string;
    parseType: string;
    parsePath: string;
  }>;
  data: string;
  attConditions: string;
  timestamp: number;
  additionParams: string;
  attestors: Array<{
    attestorAddr: string;
    url: string;
  }>;
  signatures: string[];
}

export interface BountyTimelineEvent {
  id: string;
  at: number;
  title: string;
  detail: string;
  actor: string;
}

export interface BountyPayoutReceipt {
  receiptId: string;
  bountyId: string;
  contributorAddress: string;
  contributorHandleMasked: string;
  platform: BountyPlatformId;
  repoSlug: string;
  artifactRef: string;
  verifiedState: string;
  rewardUsdc: number;
  artifactNullifier: string;
  attestorAddress: string;
  claimedAt: number;
  mode: "live" | "simulation";
  conditionSummary: string;
  receiptSignature: string;
}

export interface BountyRecord {
  id: string;
  numericId: number;
  title: string;
  sponsorName: string;
  sponsorAddress: string;
  platform: BountyPlatformId;
  platformName: string;
  repoSlug: string;
  artifactRef: string;
  requiredState: "MERGED" | "RESOLVED" | "COMPLETED";
  severity: BountySeverityId;
  rewardUsdc: number;
  settlementToken: "USDC" | "USDT";
  repoHash: string;
  artifactHash: string;
  templateId: string;
  expiryTimestamp: number;
  status: BountyStatusId;
  createdAt: number;
  updatedAt: number;
  summary: string;
  timeline: BountyTimelineEvent[];
  receipt: BountyPayoutReceipt | null;
}

export interface ContributorSession {
  address: string;
  displayName: string;
  handle?: string;
  email?: string;
  authMethod: "wallet" | "address" | "email";
  signedInAt: number;
}

import type { BountyRecord, PrimusAttestation } from "./types";

const PLATFORM_ENDPOINTS: Record<string, string> = {
  github: "https://api.github.com/repos",
  hackerone: "https://api.hackerone.com/v1/reports",
  gitlab: "https://gitlab.com/api/v4/projects",
  linear: "https://api.linear.app/graphql",
  bugcrowd: "https://api.bugcrowd.com/submissions",
};

export function buildSampleMergeAttestation(params: {
  contributorAddress: string;
  bounty: BountyRecord;
  verifiedState?: string;
  contributorHandle?: string;
  timestamp?: number;
}): PrimusAttestation {
  const base = PLATFORM_ENDPOINTS[params.bounty.platform] || PLATFORM_ENDPOINTS.github;
  const state = (params.verifiedState || params.bounty.requiredState).toUpperCase();
  const handle = (params.contributorHandle || "afhamdev").trim();
  const ts = params.timestamp ?? Date.now();

  return {
    recipient: params.contributorAddress,
    request: {
      url: `${base}/${params.bounty.repoSlug}/${params.bounty.artifactRef}`,
      header: JSON.stringify({ Accept: "application/json" }),
      method: "GET",
      body: "",
    },
    reponseResolve: [
      { keyName: "artifactState", parseType: "json", parsePath: "$.state" },
      { keyName: "artifactRef", parseType: "json", parsePath: "$.artifactRef" },
      { keyName: "authorHandle", parseType: "json", parsePath: "$.author.login" },
    ],
    data: JSON.stringify({
      artifactState: state,
      artifactRef: params.bounty.artifactRef,
      repoSlug: params.bounty.repoSlug,
      authorHandle: handle,
    }),
    attConditions: JSON.stringify([
      [{ field: "artifactState", op: "=", value: params.bounty.requiredState }],
    ]),
    timestamp: ts,
    additionParams: JSON.stringify({
      bountyId: params.bounty.id,
      platform: params.bounty.platform,
    }),
    attestors: [
      {
        attestorAddr: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
        url: "https://attestor.primuslabs.xyz",
      },
    ],
    signatures: ["0x" + "ab".repeat(65)],
  };
}

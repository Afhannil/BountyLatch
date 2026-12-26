"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { PlatformLogo, TokenLogo } from "@/components/PlatformMarks";
import { useContributorSession } from "@/components/ContributorSessionProvider";
import type { BountyPlatformId, BountySeverityId } from "@/lib/types";

const DEFAULT_SPONSOR = "0x31A9c4b2e87D1042f65a9c8e1204b77d5c1e8901";

const VALID_PLATFORMS: BountyPlatformId[] = [
  "github",
  "hackerone",
  "gitlab",
  "linear",
  "bugcrowd",
];

const VALID_SEVERITIES: BountySeverityId[] = ["CRITICAL", "HIGH", "CORE", "MEDIUM"];

const PLATFORM_DEFAULTS: Record<BountyPlatformId, { repo: string; ref: string }> = {
  github: { repo: "kinetix/proverCore", ref: "PR1024" },
  hackerone: { repo: "meridian/protocolSec", ref: "H19210" },
  gitlab: { repo: "helios/rollupCore", ref: "MR412" },
  linear: { repo: "prism/zkBench", ref: "LIN518" },
  bugcrowd: { repo: "aether/vaultAudit", ref: "BC820" },
};

function parsePlatformParam(raw: string | null): BountyPlatformId {
  const clean = (raw || "").trim().toLowerCase() as BountyPlatformId;
  return VALID_PLATFORMS.includes(clean) ? clean : "github";
}

function parseSeverityParam(raw: string | null): BountySeverityId {
  const clean = (raw || "").trim().toUpperCase() as BountySeverityId;
  return VALID_SEVERITIES.includes(clean) ? clean : "HIGH";
}

function parseRewardParam(raw: string | null): string {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 100 || n > 1_000_000) return "3200";
  return String(Math.round(n));
}

function FundInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session } = useContributorSession();

  const initialPlatform = parsePlatformParam(searchParams.get("platform"));
  const [title, setTitle] = useState("Implement parallel proof batching in prover worker");
  const [sponsorName, setSponsorName] = useState("Kinetix Protocol DAO");
  const [sponsorEdited, setSponsorEdited] = useState(false);
  const [sponsorAddress, setSponsorAddress] = useState(DEFAULT_SPONSOR);
  const [platform, setPlatform] = useState<BountyPlatformId>(initialPlatform);
  const [repoSlug, setRepoSlug] = useState(PLATFORM_DEFAULTS[initialPlatform].repo);
  const [artifactRef, setArtifactRef] = useState(PLATFORM_DEFAULTS[initialPlatform].ref);
  const [artifactEdited, setArtifactEdited] = useState(false);
  const [severity, setSeverity] = useState<BountySeverityId>(
    parseSeverityParam(searchParams.get("severity"))
  );
  const [rewardUsdc, setRewardUsdc] = useState(
    parseRewardParam(searchParams.get("reward"))
  );
  const [settlementToken, setSettlementToken] = useState<"USDC" | "USDT">("USDC");
  const [expiryDays, setExpiryDays] = useState("30");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session?.displayName && !sponsorEdited) {
      setSponsorName(session.displayName);
    }
  }, [session, sponsorEdited]);

  const parsedReward = Number(rewardUsdc);
  const numReward = Number.isFinite(parsedReward)
    ? Math.min(1_000_000, Math.max(100, Math.round(parsedReward)))
    : 3200;
  const triggerText =
    platform === "github" || platform === "gitlab"
      ? "MERGED"
      : platform === "linear"
        ? "COMPLETED"
        : "RESOLVED";

  const handlePlatformChange = (next: BountyPlatformId) => {
    setPlatform(next);
    if (!artifactEdited) {
      setRepoSlug(PLATFORM_DEFAULTS[next].repo);
      setArtifactRef(PLATFORM_DEFAULTS[next].ref);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^0x[a-fA-F0-9]{40}$/.test(sponsorAddress.trim())) {
      setError("Enter a valid 42 character Base EVM sponsor wallet address starting with 0x.");
      return;
    }
    if (!Number.isFinite(parsedReward) || parsedReward < 100 || parsedReward > 1_000_000) {
      setError("Escrowed reward must be between 100 and 1,000,000 USDC.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bounties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sponsorName,
          sponsorAddress: sponsorAddress.trim(),
          platform,
          repoSlug: repoSlug.trim(),
          artifactRef: artifactRef.trim(),
          severity,
          rewardUsdc: numReward,
          settlementToken,
          expiryDays: Math.min(90, Math.max(7, Number(expiryDays) || 30)),
        }),
      });
      const data = (await res.json()) as { bounty?: { id: string }; error?: string };
      if (!res.ok || !data.bounty) {
        throw new Error(data.error || "Could not fund escrowed bounty.");
      }
      router.push(`/bounties/${data.bounty.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bounty creation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-1.5">
        <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
          Sponsor Escrow Studio
        </div>
        <h1 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
          Fund an Autonomous zkTLS Bounty
        </h1>
        <p className="max-w-2xl text-[15px] text-[#EAE4F8]">
          Lock USDC or USDT against a hashed repository and pull request or
          security ticket. Contributors claim automatically upon verified merge
          or resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FB7185]/45 bg-[#4C1124]/85 px-4 py-3 text-[13.5px] font-semibold text-[#FFE4E6]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FDA4AF]" />
              <span>{error}</span>
            </div>
          )}

          <div className="forge-glass rounded-[22px] p-6 space-y-4 shadow-lg">
            <h2 className="font-display text-[17px] font-bold text-[#FFFBF5]">
              1. Bounty Scope & Sponsor Treasury
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Bounty Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 text-[14px] font-semibold outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Sponsor Organization
                </label>
                <input
                  type="text"
                  required
                  value={sponsorName}
                  onChange={(e) => {
                    setSponsorEdited(true);
                    setSponsorName(e.target.value);
                  }}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 text-[14px] font-semibold outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as BountySeverityId)}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 text-[14px] font-bold outline-none"
                >
                  <option value="CRITICAL">Critical Security</option>
                  <option value="HIGH">High Priority</option>
                  <option value="CORE">Core Protocol</option>
                  <option value="MEDIUM">Medium Fix</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[12.5px] font-bold text-[#EAE4F8]">
                    Sponsor Base EVM Wallet
                  </label>
                  {session?.address && (
                    <button
                      type="button"
                      onClick={() => setSponsorAddress(session.address)}
                      className="text-[12px] font-bold text-[#FDBA74] hover:underline"
                    >
                      Use Connected Wallet
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={sponsorAddress}
                  onChange={(e) => setSponsorAddress(e.target.value)}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[13px] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="forge-glass rounded-[22px] p-6 space-y-4 shadow-lg">
            <h2 className="font-display text-[17px] font-bold text-[#FFFBF5]">
              2. Target Artifact & Escrow Amount
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Verification Platform
                </label>
                <div className="forge-input flex items-center gap-2 rounded-xl px-3 py-2.5">
                  <PlatformLogo platform={platform} size={18} />
                  <select
                    value={platform}
                    onChange={(e) => handlePlatformChange(e.target.value as BountyPlatformId)}
                    className="w-full bg-transparent text-[14px] font-bold text-[#FFFBF5] outline-none"
                  >
                    <option value="github">GitHub</option>
                    <option value="hackerone">HackerOne</option>
                    <option value="gitlab">GitLab</option>
                    <option value="linear">Linear</option>
                    <option value="bugcrowd">Bugcrowd</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Repository or Program Slug
                </label>
                <input
                  type="text"
                  required
                  value={repoSlug}
                  onChange={(e) => {
                    setArtifactEdited(true);
                    setRepoSlug(e.target.value);
                  }}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[13px] outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  PR, MR, Issue, or Report ID
                </label>
                <input
                  type="text"
                  required
                  value={artifactRef}
                  onChange={(e) => {
                    setArtifactEdited(true);
                    setArtifactRef(e.target.value);
                  }}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[13.5px] font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Escrow Window (Days)
                </label>
                <input
                  type="number"
                  min={7}
                  max={90}
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[14px] font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Reward Amount
                </label>
                <input
                  type="number"
                  min={100}
                  max={1000000}
                  step={50}
                  required
                  value={rewardUsdc}
                  onChange={(e) => setRewardUsdc(e.target.value)}
                  className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[14px] font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#EAE4F8] mb-1.5">
                  Settlement Stablecoin
                </label>
                <div className="forge-input flex items-center gap-2 rounded-xl px-3 py-2.5">
                  <TokenLogo token={settlementToken} size={18} />
                  <select
                    value={settlementToken}
                    onChange={(e) => setSettlementToken(e.target.value as "USDC" | "USDT")}
                    className="w-full bg-transparent text-[14px] font-bold text-[#FFFBF5] outline-none"
                  >
                    <option value="USDC">USDC on Base</option>
                    <option value="USDT">USDT on Base</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FB923C] px-6 py-4 text-[15.5px] font-extrabold text-[#180C2B] shadow-[0_12px_28px_rgba(251,146,60,0.34)] hover:bg-[#FDBA74] transition disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
            <span>Fund Bounty Escrow & Open Claim Room</span>
          </button>
        </form>

        {/* Live Escrow Ticket Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 forge-glass-deep rounded-[24px] p-6 text-[#FFFBF5] space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#C4B5E3]/20 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                  Live Escrow Ticket
                </div>
                <h3 className="font-display text-[20px] font-extrabold mt-0.5 text-[#FFFBF5]">
                  Automated Release Terms
                </h3>
              </div>
              <PlatformLogo platform={platform} size={24} />
            </div>

            <div className="rounded-2xl border border-[#5EEAD4]/25 bg-[#22143E]/90 p-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#EAE4F8]">Locked Payout</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[18px] font-extrabold text-[#FFFBF5]">
                  <TokenLogo token={settlementToken} size={16} />
                  <span>
                    {numReward.toLocaleString("en-US")} {settlementToken}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#EAE4F8]">Required Proof State</span>
                <span className="font-mono text-[15px] font-extrabold text-[#5EEAD4]">
                  {triggerText}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#C4B5E3]/20 pt-2.5 text-[12.5px]">
                <span className="text-[#C4B5E3]">Target Artifact</span>
                <span className="font-mono font-bold text-[#FDBA74]">
                  {repoSlug} ({artifactRef.toUpperCase()})
                </span>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-[#D7CEEE]">
              Sponsor wallets are automatically blocked from self claiming. If
              the bounty remains unclaimed after {expiryDays} days, sponsors can
              invoke refundExpiredBounty directly on Base.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FundPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 text-center font-semibold text-[#EAE4F8]">
          Loading Escrow Studio...
        </div>
      }
    >
      <FundInner />
    </Suspense>
  );
}

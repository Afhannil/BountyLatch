"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
} from "lucide-react";
import { BaseLogo, PlatformLogo, TokenLogo } from "@/components/PlatformMarks";
import { formatShortAddress, formatUsd } from "@/lib/clipboard";
import type { BountyPlatformId, BountyRecord, BountySeverityId } from "@/lib/types";

interface BountyMetrics {
  totalBounties: number;
  openCount: number;
  paidCount: number;
  totalEscrowedUsdc: number;
  totalPaidUsdc: number;
  burnedNullifiers: number;
}

const HERO_PHRASES = [
  "Instant USDC Payouts.",
  "Zero Invoice Delays.",
  "Verified On Chain.",
];

const PLATFORM_CARDS: Array<{
  id: BountyPlatformId;
  name: string;
  desc: string;
  trigger: string;
}> = [
  { id: "github", name: "GitHub", desc: "Merged open source PRs", trigger: "PR Merged" },
  { id: "hackerone", name: "HackerOne", desc: "Triaged security reports", trigger: "Resolved" },
  { id: "gitlab", name: "GitLab", desc: "Release merge requests", trigger: "MR Merged" },
  { id: "linear", name: "Linear", desc: "Protocol eng milestones", trigger: "Completed" },
  { id: "bugcrowd", name: "Bugcrowd", desc: "Smart contract findings", trigger: "Accepted" },
];

const SEVERITY_DEFAULTS: Record<BountySeverityId, { label: string; reward: number; window: string }> = {
  MEDIUM: { label: "Medium Fix", reward: 1200, window: "14 Days" },
  CORE: { label: "Core Feature", reward: 2400, window: "30 Days" },
  HIGH: { label: "High Severity", reward: 4200, window: "30 Days" },
  CRITICAL: { label: "Critical Zero Day", reward: 8500, window: "45 Days" },
};

const FAQ_ITEMS = [
  {
    q: "How does BountyLatch settle open source and bug bounties without manual admins?",
    a: "Sponsors lock USDC or USDT inside BountyLatchVault against a hashed repository and pull request or report ID. Once GitHub, GitLab, HackerOne, Linear, or Bugcrowd confirms the merged or resolved status, the contributor proves that live HTTPS response in Chrome using Primus zkTLS and claims funds atomically.",
  },
  {
    q: "Does a whitehat researcher have to expose private vulnerability logs publicly?",
    a: "No. Primus zkTLS runs locally in the contributor browser via proxytls and attests only the verified report status, artifact reference, and hashed handle. Raw exploit traces, private repository code, and API tokens stay strictly private.",
  },
  {
    q: "What stops someone from claiming two bounties with the same merged pull request?",
    a: "Every verified payout derives a deterministic keccak256 Artifact Nullifier from the platform, repository slug, artifact reference, and bounty ID. Both the backend API and BountyLatchVault.sol burn that nullifier permanently and reject replays with HTTP 409.",
  },
  {
    q: "Can reviewers test merge proof verification and automated USDC payout right now?",
    a: "Yes. Open bounty BL9001 (Kinetix Protocol DAO GitHub PR914), test rejecting an unmerged OPEN PR status, then run Simulate Merged PR Proof to watch the 3,200 USDC escrow release and burn the artifact nullifier immediately.",
  },
];

export default function HomePage() {
  const [bounties, setBounties] = useState<BountyRecord[]>([]);
  const [loadingBounties, setLoadingBounties] = useState(true);
  const [metrics, setMetrics] = useState<BountyMetrics | null>(null);
  const [simPlatform, setSimPlatform] = useState<BountyPlatformId>("github");
  const [simSeverity, setSimSeverity] = useState<BountySeverityId>("HIGH");
  const [simReward, setSimReward] = useState<number>(3200);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [phraseIdx, setPhraseIdx] = useState<number>(0);

  useEffect(() => {
    fetch("/api/bounties")
      .then((r) => r.json())
      .then((d: { bounties?: BountyRecord[]; metrics?: BountyMetrics }) => {
        if (Array.isArray(d.bounties)) setBounties(d.bounties);
        if (d.metrics) setMetrics(d.metrics);
      })
      .catch(() => {})
      .finally(() => setLoadingBounties(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPhraseIdx((i) => (i + 1) % HERO_PHRASES.length);
    }, 3300);
    return () => window.clearInterval(timer);
  }, []);

  const simMeta = useMemo(() => {
    const platformLabel =
      PLATFORM_CARDS.find((p) => p.id === simPlatform)?.name || "GitHub";
    const triggerLabel =
      PLATFORM_CARDS.find((p) => p.id === simPlatform)?.trigger || "PR Merged";
    return {
      platformLabel,
      triggerLabel,
      netPayout: simReward,
      protocolFee: "0.00 USDC",
      window: SEVERITY_DEFAULTS[simSeverity].window,
    };
  }, [simPlatform, simSeverity, simReward]);

  const visibleBounties = useMemo(() => {
    const list =
      statusFilter === "ALL"
        ? bounties
        : bounties.filter((b) => b.status === statusFilter);
    return list.slice(0, 6);
  }, [bounties, statusFilter]);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="border-b border-[#FB923C]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FB923C]/45 bg-[#281648]/85 backdrop-blur-md px-3.5 py-1.5 text-[12.5px] font-bold text-[#FDBA74] shadow-xs">
                <span className="h-2 w-2 rounded-full bg-[#5EEAD4]" />
                <span>Autonomous Open Source & Bug Bounty Escrow on Base</span>
              </div>

              <h1 className="font-display text-[38px] sm:text-[52px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#FFFBF5]">
                Merge Your Fix.
                <span
                  key={phraseIdx}
                  className="block text-[#FB923C] mt-1.5 anim-headline-in"
                >
                  {HERO_PHRASES[phraseIdx]}
                </span>
              </h1>

              <p className="max-w-xl text-[16.5px] leading-[1.68] text-[#EAE4F8]">
                Protocols lock USDC rewards in Base escrow against GitHub PRs,
                GitLab MRs, HackerOne reports, Linear issues, and Bugcrowd
                audits. Contributors prove live merged or resolved states via
                Primus zkTLS and claim instantly with zero invoices.
              </p>

              {/* Supported Real Platform Marks */}
              <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] font-bold text-[#FFFBF5]">
                {PLATFORM_CARDS.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C4B5E3]/25 bg-[#281648]/80 px-3 py-1.5 backdrop-blur-sm"
                  >
                    <PlatformLogo platform={p.id} size={15} />
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/fund?platform=${simPlatform}&reward=${simReward}&severity=${simSeverity}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FB923C] px-6 py-3.5 text-[15px] font-extrabold text-[#180C2B] shadow-[0_12px_28px_rgba(251,146,60,0.34)] hover:bg-[#FDBA74] transition"
                >
                  <span>Escrow {formatUsd(simReward)} Bounty</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/bounties/BL9001"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#5EEAD4]/45 bg-[#281648]/85 backdrop-blur-md px-5 py-3.5 text-[15px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
                >
                  <span>Test zkTLS PR Claim</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Protocol KPI Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-[#FB923C]/20">
                <div>
                  <div className="font-display text-[22px] font-extrabold tabular-nums text-[#FFFBF5]">
                    {formatUsd(metrics?.totalEscrowedUsdc ?? 12950)}
                  </div>
                  <div className="text-[12px] font-semibold text-[#C4B5E3]">
                    Locked Escrow
                  </div>
                </div>
                <div>
                  <div className="font-display text-[22px] font-extrabold tabular-nums text-[#5EEAD4]">
                    {formatUsd(metrics?.totalPaidUsdc ?? 6900)}
                  </div>
                  <div className="text-[12px] font-semibold text-[#C4B5E3]">
                    Auto Settled
                  </div>
                </div>
                <div>
                  <div className="font-display text-[22px] font-extrabold tabular-nums text-[#FB923C]">
                    {metrics?.openCount ?? 4} Open
                  </div>
                  <div className="text-[12px] font-semibold text-[#C4B5E3]">
                    Active Bounties
                  </div>
                </div>
                <div>
                  <div className="font-display text-[22px] font-extrabold tabular-nums text-[#FFFBF5]">
                    {metrics?.burnedNullifiers ?? 2} Proofs
                  </div>
                  <div className="text-[12px] font-semibold text-[#C4B5E3]">
                    Nullifiers Burned
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Interactive Autonomous Bounty Escrow Estimator */}
            <div className="lg:col-span-6">
              <div className="forge-glass-deep rounded-[26px] p-6 sm:p-7 text-[#FFFBF5] shadow-[0_26px_64px_rgba(12,6,26,0.55)] space-y-5">
                <div className="flex items-center justify-between border-b border-[#C4B5E3]/20 pb-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                      Live Bounty Escrow Desk
                    </div>
                    <h2 className="font-display text-[20px] font-extrabold text-[#FFFBF5] mt-0.5">
                      Instant Bounty Payout Estimator
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#FB923C]/20 border border-[#FB923C]/50 px-3 py-1 font-mono text-[11.5px] font-bold text-[#FDBA74]">
                    {simMeta.triggerLabel}
                  </span>
                </div>

                {/* Platform Selector */}
                <div className="space-y-2">
                  <label className="block text-[12.5px] font-semibold text-[#EAE4F8]">
                    Select Developer or Security Platform
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {PLATFORM_CARDS.map((p) => {
                      const active = simPlatform === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSimPlatform(p.id)}
                          className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11.5px] font-bold transition ${
                            active
                              ? "border-[#FB923C] bg-[#3B2266] text-[#FFFBF5] shadow-sm"
                              : "border-[#C4B5E3]/25 bg-[#21133C]/85 text-[#D7CEEE] hover:border-[#5EEAD4]/55 hover:text-[#FFFBF5]"
                          }`}
                        >
                          <PlatformLogo platform={p.id} size={18} />
                          <span>{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Severity Tier Buttons */}
                <div className="space-y-2">
                  <label className="block text-[12.5px] font-semibold text-[#EAE4F8]">
                    Bounty Classification
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(["MEDIUM", "CORE", "HIGH", "CRITICAL"] as BountySeverityId[]).map((sev) => {
                      const active = simSeverity === sev;
                      return (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => {
                            setSimSeverity(sev);
                            setSimReward(SEVERITY_DEFAULTS[sev].reward);
                          }}
                          className={`rounded-xl border px-2.5 py-2 text-[12px] font-bold transition ${
                            active
                              ? "border-[#5EEAD4] bg-[#2D1A52] text-[#5EEAD4]"
                              : "border-[#C4B5E3]/25 bg-[#21133C]/80 text-[#D7CEEE] hover:border-[#FB923C]/50"
                          }`}
                        >
                          {SEVERITY_DEFAULTS[sev].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reward Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[12.5px] font-semibold text-[#EAE4F8]">
                      Escrowed USDC Bounty Reward
                    </label>
                    <span className="font-mono text-[20px] font-extrabold text-[#FDBA74] tabular-nums">
                      {simReward.toLocaleString("en-US")} USDC
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={15000}
                    step={250}
                    value={simReward}
                    onChange={(e) => setSimReward(Number(e.target.value))}
                    className="w-full accent-[#FB923C] cursor-pointer"
                  />
                  <div className="flex justify-between font-mono text-[11px] text-[#C4B5E3]">
                    <span>500 USDC</span>
                    <span>5,000 USDC</span>
                    <span>15,000 USDC</span>
                  </div>
                </div>

                {/* Settlement Summary Box */}
                <div className="rounded-2xl border border-[#5EEAD4]/25 bg-[#22143E]/90 p-4 space-y-2.5">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#C4B5E3]">
                        Contributor Net
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[17px] font-extrabold text-[#FFFBF5] tabular-nums">
                        <TokenLogo token="USDC" size={16} />
                        <span>{simMeta.netPayout.toLocaleString("en-US")}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#C4B5E3]">
                        Protocol Fee
                      </div>
                      <div className="mt-1 font-mono text-[17px] font-extrabold text-[#5EEAD4]">
                        0%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#C4B5E3]">
                        Escrow Window
                      </div>
                      <div className="mt-1 font-mono text-[17px] font-extrabold text-[#FDBA74]">
                        {simMeta.window}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#C4B5E3]/20 pt-2.5 text-[12.5px] text-[#EAE4F8]">
                    <span>Verification Trigger</span>
                    <span className="font-mono font-bold text-[#5EEAD4]">
                      {simMeta.platformLabel} · {simMeta.triggerLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12.5px] text-[#EAE4F8]">
                    <span>On Chain Escrow Vault</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#FFFBF5]">
                      <BaseLogo size={14} />
                      <span>Base Sepolia</span>
                    </span>
                  </div>
                </div>

                <Link
                  href={`/fund?platform=${simPlatform}&reward=${simReward}&severity=${simSeverity}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB923C] px-5 py-3.5 text-[14.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition shadow-md"
                >
                  <span>Lock Escrowed Bounty on Base</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Supported Developer & Security Platforms */}
      <section className="border-b border-[#FB923C]/20 bg-[#180E2D]/60 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
            <div>
              <div className="text-[12px] font-extrabold uppercase tracking-wider text-[#FB923C]">
                Verified Engineering Triggers
              </div>
              <h2 className="font-display text-[24px] font-extrabold text-[#FFFBF5] mt-0.5">
                Attest real code merges and security resolutions in seconds
              </h2>
            </div>
            <Link
              href="/bounties"
              className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#5EEAD4] hover:text-[#FDBA74] transition"
            >
              <span>Browse All Active Bounties</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {PLATFORM_CARDS.map((p) => (
              <Link
                key={p.id}
                href={`/fund?platform=${p.id}`}
                className="group forge-glass rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-[#5EEAD4]/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <PlatformLogo platform={p.id} size={24} />
                  <span className="font-mono text-[10.5px] font-bold text-[#5EEAD4] bg-[#5EEAD4]/15 border border-[#5EEAD4]/35 px-2 py-0.5 rounded-md">
                    {p.trigger}
                  </span>
                </div>
                <div className="font-display text-[16px] font-bold text-[#FFFBF5] group-hover:text-[#FDBA74] transition">
                  {p.name}
                </div>
                <div className="text-[13px] text-[#D7CEEE]">{p.desc}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Live Bounty Board */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
              Live Escrow Board
            </div>
            <h2 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
              Funded Open Source & Security Bounties
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "All Bounties" },
              { id: "OPEN", label: "Open Escrow" },
              { id: "PAID", label: "Auto Settled" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-[13px] font-bold transition ${
                  statusFilter === tab.id
                    ? "bg-[#FB923C] text-[#180C2B]"
                    : "forge-glass text-[#EAE4F8] hover:border-[#5EEAD4]/60 hover:text-[#FFFBF5]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 overflow-x-auto forge-glass rounded-[22px] shadow-xl">
          <table className="w-full min-w-[820px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#FB923C]/20 bg-[#160D2A]/85 text-[11.5px] font-extrabold uppercase tracking-wider text-[#C4B5E3]">
                <th className="px-5 py-4">Bounty & Repository</th>
                <th className="px-5 py-4">Platform</th>
                <th className="px-5 py-4">Escrowed Reward</th>
                <th className="px-5 py-4">Trigger State</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4B5E3]/15">
              {loadingBounties ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center font-semibold text-[#EAE4F8]">
                    Loading live escrowed bounties...
                  </td>
                </tr>
              ) : visibleBounties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center space-y-3">
                    <div className="font-semibold text-[#EAE4F8]">
                      No bounties match the selected filter right now.
                    </div>
                    <button
                      type="button"
                      onClick={() => setStatusFilter("ALL")}
                      className="rounded-xl bg-[#FB923C] px-4 py-2 text-[13px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
                    >
                      Show All Bounties
                    </button>
                  </td>
                </tr>
              ) : (
                visibleBounties.map((b) => (
                <tr key={b.id} className="hover:bg-[#311D57]/55 transition">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-bold text-[#FDBA74] bg-[#FB923C]/20 border border-[#FB923C]/40 px-2 py-0.5 rounded-md">
                        {b.id}
                      </span>
                      <span className="font-bold text-[#FFFBF5]">{b.title}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-[#C4B5E3]">
                      {b.sponsorName} · {b.repoSlug} ({b.artifactRef})
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-2 rounded-lg border border-[#C4B5E3]/25 bg-[#20123A]/85 px-2.5 py-1 text-[12.5px] font-bold text-[#FFFBF5]">
                      <PlatformLogo platform={b.platform} size={15} />
                      <span>{b.platformName}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[14.5px] font-bold text-[#FFFBF5] tabular-nums">
                      <TokenLogo token={b.settlementToken} size={16} />
                      <span>
                        {b.rewardUsdc.toLocaleString("en-US")} {b.settlementToken}
                      </span>
                    </div>
                    <div className="text-[11.5px] font-mono text-[#FDBA74]">{b.severity}</div>
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] font-bold text-[#5EEAD4]">
                    {b.requiredState}
                    <div className="font-sans text-[11.5px] font-medium text-[#C4B5E3]">
                      {formatShortAddress(b.sponsorAddress)}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {b.status === "OPEN" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FB923C]/20 border border-[#FB923C]/50 px-3 py-1 text-[12px] font-bold text-[#FDBA74]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Open Escrow</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/50 px-3 py-1 text-[12px] font-bold text-[#5EEAD4]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Settled</span>
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/bounties/${b.id}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-extrabold transition ${
                        b.status === "OPEN"
                          ? "bg-[#FB923C] text-[#180C2B] hover:bg-[#FDBA74]"
                          : "border border-[#5EEAD4]/40 bg-[#281648] text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74]"
                      }`}
                    >
                      <span>{b.status === "OPEN" ? "Claim Bounty" : "Inspect Proof"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Editorial 4 Stage Settlement Flow */}
      <section className="border-y border-[#FB923C]/20 bg-[#180E2D]/65 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-18">
          <div className="max-w-2xl space-y-2">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
              How BountyLatch Works
            </div>
            <h2 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
              Four verifiable steps from merged code to instant Base USDC
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                tag: "ESCROW",
                title: "Lock Reward & Hash",
                desc: "Maintainers deposit USDC into BountyLatchVault bound to a keccak256 hash of the repository and PR or report reference.",
              },
              {
                num: "02",
                tag: "SHIP",
                title: "Merge or Resolve Fix",
                desc: "Contributors ship the pull request or security patch through normal GitHub, GitLab, HackerOne, Linear, or Bugcrowd review.",
              },
              {
                num: "03",
                tag: "ATTEST",
                title: "Prove Status in Chrome",
                desc: "Primus zkTLS verifies the live HTTPS response confirming merged or resolved status without exposing tokens or logs.",
              },
              {
                num: "04",
                tag: "RELEASE",
                title: "Burn Nullifier & Pay",
                desc: "BountyLatchVault verifies the Primus attestor signature, burns the artifact nullifier, and releases USDC atomically.",
              },
            ].map((st) => (
              <div
                key={st.num}
                className="forge-glass rounded-2xl p-6 space-y-4 hover:border-[#5EEAD4]/55 transition"
              >
                <div className="flex items-baseline justify-between border-b border-[#C4B5E3]/20 pb-3.5">
                  <span className="font-display text-[32px] font-extrabold leading-none text-[#5EEAD4] tabular-nums">
                    {st.num}
                  </span>
                  <span className="font-mono text-[11px] font-bold tracking-wider text-[#FDBA74]">
                    {st.tag}
                  </span>
                </div>
                <h3 className="font-display text-[18px] font-bold text-[#FFFBF5]">
                  {st.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-[#EAE4F8]">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Security Architecture */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-18">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
              Protocol Security Guarantees
            </div>
            <h2 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
              Cryptographic escrow with zero trusted payout multisigs
            </h2>
            <p className="text-[15.5px] leading-relaxed text-[#EAE4F8]">
              Every merge condition, self claim guard, freshness timer, and
              artifact nullifier is enforced both on our backend verifier and
              inside BountyLatchVault.sol on Base.
            </p>
            <Link
              href="/vault"
              className="inline-flex items-center gap-2 rounded-xl border border-[#5EEAD4]/55 bg-[#281648]/85 px-5 py-3 text-[14px] font-bold text-[#5EEAD4] hover:bg-[#5EEAD4] hover:text-[#180C2B] transition"
            >
              <Code2 className="h-4 w-4" />
              <span>Inspect BountyLatchVault.sol</span>
            </Link>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                spec: "GUARD 01",
                tag: "Artifact Nullifier",
                title: "Zero Double Claim Replays",
                body: "Each merged PR or security ticket burns a unique keccak256 artifact nullifier so one commit can never claim twice.",
              },
              {
                spec: "GUARD 02",
                tag: "State Matching",
                title: "Strict Merged State Check",
                body: "Draft, open, or rejected PRs fail verification with HTTP 422; only verified MERGED, RESOLVED, or COMPLETED states unlock escrow.",
              },
              {
                spec: "GUARD 03",
                tag: "15m Freshness",
                title: "Anti Stale Proof Window",
                body: "Attestations older than 15 minutes are rejected automatically and sponsors cannot self claim active escrow balances.",
              },
              {
                spec: "GUARD 04",
                tag: "Base Verifier",
                title: "Direct IPrimusZKTLS Settlement",
                body: "Smart contracts verify Primus attestations on Base Sepolia and Base Mainnet before transferring ERC20 USDC.",
              },
            ].map((item) => (
              <div
                key={item.spec}
                className="forge-glass rounded-2xl border-l-[3px] border-l-[#FB923C] p-6 space-y-2.5"
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                  <span className="text-[#C4B5E3]">{item.spec}</span>
                  <span className="text-[#5EEAD4]">{item.tag}</span>
                </div>
                <h3 className="font-display text-[17.5px] font-bold text-[#FFFBF5]">
                  {item.title}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[#EAE4F8]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ Accordion */}
      <section className="border-t border-[#FB923C]/20 bg-[#180E2D]/65 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 space-y-7">
          <div className="text-center space-y-2">
            <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
              Contributor & Maintainer Guide
            </div>
            <h2 className="font-display text-[30px] sm:text-[36px] font-extrabold tracking-tight text-[#FFFBF5]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const opened = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="forge-glass rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(opened ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-4.5 text-left font-display text-[15.5px] font-bold text-[#FFFBF5] hover:text-[#FDBA74] transition"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#FB923C] transition-transform ${
                        opened ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {opened && (
                    <div className="px-6 pb-5 pt-3 text-[14.5px] leading-relaxed text-[#EAE4F8] border-t border-[#C4B5E3]/20 bg-[#160D2A]/75">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

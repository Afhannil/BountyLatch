"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Plus, Search } from "lucide-react";
import { PlatformLogo, TokenLogo } from "@/components/PlatformMarks";
import type { BountyRecord } from "@/lib/types";

function BountiesInner() {
  const [bounties, setBounties] = useState<BountyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    fetch("/api/bounties")
      .then((r) => r.json())
      .then((d: { bounties?: BountyRecord[] }) => {
        if (Array.isArray(d.bounties)) setBounties(d.bounties);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bounties.filter((b) => {
      if (platform !== "all" && b.platform !== platform) return false;
      if (status !== "all" && b.status !== status) return false;
      if (
        q &&
        !b.id.toLowerCase().includes(q) &&
        !b.title.toLowerCase().includes(q) &&
        !b.repoSlug.toLowerCase().includes(q) &&
        !b.sponsorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bounties, query, platform, status]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
            Autonomous Escrow Marketplace
          </div>
          <h1 className="font-display text-[34px] sm:text-[40px] font-extrabold tracking-tight text-[#FFFBF5]">
            Open Source & Bug Bounties
          </h1>
          <p className="text-[15px] text-[#EAE4F8]">
            Pick any funded repository milestone, prove your merged PR or
            resolved report via Primus zkTLS, and claim Base USDC immediately.
          </p>
        </div>

        <Link
          href="/fund"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB923C] px-5 py-3 text-[14.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition shrink-0 shadow-md"
        >
          <Plus className="h-4 w-4" />
          <span>Fund New Bounty</span>
        </Link>
      </div>

      <div className="forge-glass rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 shadow-lg">
        <div className="md:col-span-6 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C4B5E3]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bounty ID, repository, or sponsor..."
            className="forge-input w-full rounded-xl pl-10 pr-4 py-2.5 text-[14px] outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="forge-input w-full rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold outline-none"
          >
            <option value="all">All Platforms</option>
            <option value="github">GitHub</option>
            <option value="hackerone">HackerOne</option>
            <option value="gitlab">GitLab</option>
            <option value="linear">Linear</option>
            <option value="bugcrowd">Bugcrowd</option>
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="forge-input w-full rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold outline-none"
          >
            <option value="all">All States</option>
            <option value="OPEN">Open Escrow</option>
            <option value="PAID">Settled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="forge-glass rounded-2xl p-14 text-center font-semibold text-[#EAE4F8]">
          Loading escrowed bounties...
        </div>
      ) : filtered.length === 0 ? (
        <div className="forge-glass rounded-2xl p-12 text-center space-y-4">
          <div className="font-display text-[20px] font-bold text-[#FFFBF5]">
            No matching bounties found
          </div>
          <p className="text-[14px] text-[#D7CEEE]">
            Try clearing your search term or switching the platform and status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPlatform("all");
              setStatus("all");
            }}
            className="inline-flex items-center justify-center rounded-xl bg-[#FB923C] px-5 py-2.5 text-[13.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="forge-glass flex flex-col justify-between rounded-[22px] p-6 hover:border-[#5EEAD4]/60 transition space-y-5 shadow-lg"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-bold text-[#FDBA74] bg-[#FB923C]/20 border border-[#FB923C]/40 px-2.5 py-0.5 rounded-lg">
                      {b.id}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4B5E3]/25 bg-[#20123A]/85 px-2.5 py-0.5 text-[12px] font-bold text-[#FFFBF5]">
                      <PlatformLogo platform={b.platform} size={14} />
                      <span>{b.platformName}</span>
                    </span>
                  </div>
                  {b.status === "OPEN" ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#FDBA74]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#5EEAD4]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Paid</span>
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-[17.5px] font-bold text-[#FFFBF5] leading-snug">
                    {b.title}
                  </h3>
                  <div className="mt-1 font-mono text-[12px] text-[#C4B5E3]">
                    {b.repoSlug} · {b.artifactRef}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#C4B5E3]/20 bg-[#170E2B]/85 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-[#C4B5E3]">
                      Escrowed Reward
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[18px] font-extrabold text-[#FFFBF5]">
                      <TokenLogo token={b.settlementToken} size={16} />
                      <span>{b.rewardUsdc.toLocaleString("en-US")}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold uppercase text-[#C4B5E3]">
                      Trigger
                    </div>
                    <div className="mt-1 font-mono text-[14px] font-bold text-[#5EEAD4]">
                      {b.requiredState}
                    </div>
                  </div>
                </div>
              </div>

              <Link
                href={`/bounties/${b.id}`}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-[14px] font-extrabold transition ${
                  b.status === "OPEN"
                    ? "bg-[#FB923C] text-[#180C2B] hover:bg-[#FDBA74]"
                    : "border border-[#5EEAD4]/40 bg-[#281648] text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74]"
                }`}
              >
                <span>
                  {b.status === "OPEN"
                    ? "Open Merge & Claim Room"
                    : "Inspect Verified Payout"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BountiesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 text-center font-semibold text-[#EAE4F8]">
          Loading Bounty Board...
        </div>
      }
    >
      <BountiesInner />
    </Suspense>
  );
}

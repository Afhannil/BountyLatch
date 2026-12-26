"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Code2, Copy, Cpu, ExternalLink, ShieldCheck } from "lucide-react";
import { BaseLogo } from "@/components/PlatformMarks";
import {
  BASE_NETWORKS,
  BOUNTY_VAULT_SOLIDITY,
  computeClientArtifactNullifier,
  encodeClaimBountyCalldata,
  encodeFundBountyCalldata,
  encodeRefundBountyCalldata,
} from "@/lib/onchain";
import { buildSampleMergeAttestation } from "@/lib/sampleProof";
import { copyToClipboard } from "@/lib/clipboard";
import type { BountyRecord } from "@/lib/types";

function VaultInner() {
  const searchParams = useSearchParams();
  const [bounties, setBounties] = useState<BountyRecord[]>([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("bounty") || "BL9001");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/bounties")
      .then((r) => r.json())
      .then((d: { bounties?: BountyRecord[] }) => {
        if (Array.isArray(d.bounties)) setBounties(d.bounties);
      })
      .catch(() => {});
  }, []);

  const active = useMemo(() => {
    return (
      bounties.find((b) => b.id.toUpperCase() === selectedId.toUpperCase()) ||
      bounties[0] ||
      null
    );
  }, [bounties, selectedId]);

  const fundHex = useMemo(() => {
    if (!active) return "0x";
    try {
      return encodeFundBountyCalldata({
        tokenAddress: BASE_NETWORKS.baseSepolia.usdcAddress,
        rewardUsdc: active.rewardUsdc,
        platform: active.platform,
        repoHash: active.repoHash,
        artifactHash: active.artifactHash,
        expiryTimestamp: active.expiryTimestamp,
      });
    } catch {
      return "0x";
    }
  }, [active]);

  const claimHex = useMemo(() => {
    if (!active) return "0x";
    try {
      const att = buildSampleMergeAttestation({
        contributorAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
        bounty: active,
        timestamp: 1798326000000,
      });
      const nf =
        active.receipt?.artifactNullifier ||
        computeClientArtifactNullifier({
          platform: active.platform,
          repoSlug: active.repoSlug,
          artifactRef: active.artifactRef,
          bountyNumericId: active.numericId,
        });
      return encodeClaimBountyCalldata({
        numericBountyId: active.numericId,
        artifactNullifier: nf,
        attestation: att,
      });
    } catch {
      return "0x";
    }
  }, [active]);

  const refundHex = useMemo(() => {
    if (!active) return "0x";
    try {
      return encodeRefundBountyCalldata(active.numericId);
    } catch {
      return "0x";
    }
  }, [active]);

  const doCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-1.5">
        <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
          Base Smart Contract Settlement
        </div>
        <h1 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
          BountyLatchVault Solidity Studio
        </h1>
        <p className="max-w-2xl text-[15px] text-[#EAE4F8]">
          Non custodial ERC20 bounty vault invoking Primus IPrimusZKTLS on Base
          Sepolia and Base Mainnet with live ethers v6 ABI calldata encoders.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[BASE_NETWORKS.baseSepolia, BASE_NETWORKS.baseMainnet].map((net) => (
          <div
            key={net.chainId}
            className="forge-glass rounded-2xl p-5 flex items-center justify-between gap-4 shadow-lg"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <BaseLogo size={22} />
                <span className="font-display text-[16px] font-bold text-[#FFFBF5]">
                  {net.name}
                </span>
                <span className="rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#5EEAD4]">
                  Chain {net.chainId}
                </span>
              </div>
              <div className="mt-1.5 truncate font-mono text-[12px] text-[#C4B5E3]">
                {net.primusVerifierAddress}
              </div>
            </div>
            <a
              href={`${net.explorerBase}/address/${net.primusVerifierAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#C4B5E3]/40 bg-[#281648] px-3.5 py-2 text-[12.5px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
            >
              <span>BaseScan</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>

      <div className="forge-glass rounded-[22px] p-6 space-y-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#5EEAD4]" />
            <h2 className="font-display text-[19px] font-bold text-[#FFFBF5]">
              Triple Live ethers v6 Calldata Encoders
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {bounties.length > 0 && active && (
              <select
                value={active.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="forge-input rounded-xl px-3 py-1.5 text-[13px] font-bold outline-none"
              >
                {bounties.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} · {b.artifactRef} ({b.rewardUsdc} {b.settlementToken})
                  </option>
                ))}
              </select>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/45 px-3 py-1 text-[12px] font-bold text-[#5EEAD4]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>ABI Verified</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[
            { key: "fund", label: "1. fundBounty (Escrow Deposit)", hex: fundHex, tone: "text-[#FDBA74]" },
            { key: "claim", label: "2. claimMergedBounty (IPrimusZKTLS)", hex: claimHex, tone: "text-[#5EEAD4]" },
            { key: "refund", label: "3. refundExpiredBounty (Sponsor)", hex: refundHex, tone: "text-[#DDD6FE]" },
          ].map((b) => (
            <div key={b.key} className="rounded-2xl bg-[#150C28]/90 border border-[#C4B5E3]/25 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-[#FFFBF5] truncate">{b.label}</span>
                <button
                  type="button"
                  onClick={() => doCopy(b.hex, b.key)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#35205C] px-2.5 py-1 text-[11px] font-bold text-[#FFFBF5] hover:bg-[#FB923C] hover:text-[#180C2B] transition"
                >
                  {copiedKey === b.key ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedKey === b.key ? "Copied" : "Hex"}</span>
                </button>
              </div>
              <div className={`vault-scroll max-h-32 overflow-y-auto pr-1 break-all font-mono text-[10.5px] leading-relaxed ${b.tone}`}>
                {b.hex}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden forge-glass rounded-[22px] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#C4B5E3]/20 bg-[#160D2A]/85 px-6 py-4">
          <div className="inline-flex items-center gap-2">
            <Code2 className="h-4.5 w-4.5 text-[#FB923C]" />
            <span className="font-mono text-[13.5px] font-bold text-[#FFFBF5]">
              contracts/BountyLatchVault.sol
            </span>
          </div>
          <button
            type="button"
            onClick={() => doCopy(BOUNTY_VAULT_SOLIDITY, "sol")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5E3]/40 bg-[#281648] px-3.5 py-1.5 text-[12.5px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
          >
            {copiedKey === "sol" ? <Check className="h-3.5 w-3.5 text-[#5EEAD4]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedKey === "sol" ? "Copied Solidity" : "Copy Contract"}</span>
          </button>
        </div>
        <pre className="vault-scroll overflow-x-auto bg-[#150C28]/90 p-6 font-mono text-[12px] leading-relaxed text-[#EAE4F8]">
          {BOUNTY_VAULT_SOLIDITY}
        </pre>
      </div>
    </div>
  );
}

export default function VaultPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 text-center font-semibold text-[#EAE4F8]">
          Loading Escrow Vault Studio...
        </div>
      }
    >
      <VaultInner />
    </Suspense>
  );
}

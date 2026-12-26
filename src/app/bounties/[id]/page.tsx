"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Fingerprint,
  Loader2,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { PlatformLogo, TokenLogo } from "@/components/PlatformMarks";
import { useContributorSession } from "@/components/ContributorSessionProvider";
import { copyToClipboard, formatShortAddress } from "@/lib/clipboard";
import { buildSampleMergeAttestation } from "@/lib/sampleProof";
import type { BountyRecord, PrimusAttestation } from "@/lib/types";

interface PrimusStatus {
  configured: boolean;
  appId: string | null;
}

const DEFAULT_CONTRIBUTOR = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

export default function BountyClaimRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { session } = useContributorSession();
  const [bounty, setBounty] = useState<BountyRecord | null>(null);
  const [status, setStatus] = useState<PrimusStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"live" | "sim" | null>(null);
  const [simState, setSimState] = useState("MERGED");
  const [handleInput, setHandleInput] = useState("afhamdev");
  const [payoutWallet, setPayoutWallet] = useState(DEFAULT_CONTRIBUTOR);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (session?.address) setPayoutWallet(session.address);
    if (session?.handle) setHandleInput(session.handle);
  }, [session]);

  useEffect(() => {
    Promise.all([
      fetch(`/api/bounties/${encodeURIComponent(id)}`).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/primus/status").then((r) => r.json()),
    ])
      .then(([bData, sData]) => {
        if (bData?.bounty) {
          setBounty(bData.bounty);
          setSimState(bData.bounty.requiredState);
        }
        if (sData) setStatus(sData);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const doCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleLiveClaim = async () => {
    if (!bounty) return;
    setBanner(null);
    const trimmedWallet = payoutWallet.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmedWallet)) {
      setBanner({
        type: "err",
        text: "Enter a valid 42 character EVM contributor payout address starting with 0x.",
      });
      return;
    }
    if (!status?.configured || !status.appId) {
      setBanner({
        type: "err",
        text: "Local Preview Mode is active. Add Primus App ID and Secret to run live extension proofs, or click Simulate Merged PR Proof below to test the full verification and payout pipeline.",
      });
      return;
    }

    setBusy("live");
    try {
      const mod = await import("@primuslabs/zktls-js-sdk");
      const primus = new mod.PrimusZKTLS();
      await primus.init(status.appId);
      const req = primus.generateRequestParams(bounty.templateId, trimmedWallet);
      req.setAttMode({ algorithmType: "proxytls", resultType: "plain" });
      req.setAttConditions([
        [{ field: "artifactState", op: "=", value: bounty.requiredState }],
      ]);
      const signParams = req.toJsonString();

      const signRes = await fetch("/api/primus/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signParams }),
      });
      const signData = (await signRes.json()) as { signResult?: string; error?: string };
      if (!signRes.ok || !signData.signResult) {
        throw new Error(signData.error || "Server request signing failed.");
      }

      const attestation = (await primus.startAttestation(
        signData.signResult
      )) as unknown as PrimusAttestation;

      const claimRes = await fetch(`/api/bounties/${encodeURIComponent(bounty.id)}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attestation,
          contributorAddress: trimmedWallet,
          allowSimulation: false,
        }),
      });
      const claimData = (await claimRes.json()) as { bounty?: BountyRecord; error?: string };
      if (!claimRes.ok || !claimData.bounty) {
        throw new Error(claimData.error || "Live zkTLS claim verification failed.");
      }

      setBounty(claimData.bounty);
      setBanner({
        type: "ok",
        text: `Live Primus zkTLS proof verified! ${claimData.bounty.rewardUsdc.toLocaleString("en-US")} ${claimData.bounty.settlementToken} released directly to ${formatShortAddress(trimmedWallet)}.`,
      });
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message?: unknown }).message || "")
            : "";
      const friendly =
        !rawMsg || /extension|install|timeout|not found/i.test(rawMsg)
          ? "Primus Chrome Extension is required for live browser zkTLS proofs. Install the Primus Extension or click Simulate Merged PR Proof to test the full verification and payout pipeline."
          : rawMsg;
      setBanner({
        type: "err",
        text: friendly,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleSimClaim = async () => {
    if (!bounty) return;
    setBanner(null);
    const trimmedWallet = payoutWallet.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmedWallet)) {
      setBanner({
        type: "err",
        text: "Enter a valid 42 character EVM contributor payout address starting with 0x.",
      });
      return;
    }
    setBusy("sim");
    try {
      const att = buildSampleMergeAttestation({
        contributorAddress: trimmedWallet,
        bounty,
        verifiedState: simState,
        contributorHandle: handleInput,
      });

      const res = await fetch(`/api/bounties/${encodeURIComponent(bounty.id)}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attestation: att,
          contributorAddress: trimmedWallet,
          allowSimulation: true,
        }),
      });
      const data = (await res.json()) as { bounty?: BountyRecord; error?: string };
      if (!res.ok || !data.bounty) {
        throw new Error(data.error || "Simulated claim failed.");
      }
      setBounty(data.bounty);
      setBanner({
        type: "ok",
        text: `Simulated zkTLS merge proof verified! ${data.bounty.rewardUsdc.toLocaleString("en-US")} ${data.bounty.settlementToken} released and artifact nullifier permanently burned.`,
      });
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Simulation claim failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 text-center font-semibold text-[#EAE4F8]">
        Loading Bounty Claim Room...
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-[28px] font-extrabold text-[#FFFBF5]">
          Bounty Not Found
        </h1>
        <Link
          href="/bounties"
          className="inline-flex items-center gap-2 rounded-xl bg-[#FB923C] px-5 py-2.5 text-[14px] font-extrabold text-[#180C2B]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Bounty Board</span>
        </Link>
      </div>
    );
  }

  const stage = bounty.status === "PAID" ? 4 : 2;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/bounties"
          className="inline-flex items-center gap-2 text-[14px] font-bold text-[#EAE4F8] hover:text-[#FDBA74] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Bounty Board</span>
        </Link>

        {status?.configured ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/50 px-3.5 py-1.5 text-[12.5px] font-bold text-[#5EEAD4]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Primus zkTLS Live</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FB923C]/20 border border-[#FB923C]/55 px-3.5 py-1.5 text-[12.5px] font-bold text-[#FDBA74]">
            <Cpu className="h-3.5 w-3.5" />
            <span>Local Preview Mode · Simulation Active</span>
          </span>
        )}
      </div>

      {/* Top Bounty Summary & 4 Stage Stepper */}
      <div className="forge-glass rounded-[22px] p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13px] font-bold text-[#FDBA74] bg-[#FB923C]/20 border border-[#FB923C]/45 px-3 py-0.5 rounded-lg">
                Bounty {bounty.id}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4B5E3]/30 bg-[#20123A]/90 px-2.5 py-0.5 text-[12.5px] font-bold text-[#FFFBF5]">
                <PlatformLogo platform={bounty.platform} size={15} />
                <span>{bounty.platformName}</span>
              </span>
              <span className="font-mono text-[12px] font-bold text-[#5EEAD4] bg-[#5EEAD4]/15 border border-[#5EEAD4]/40 px-2.5 py-0.5 rounded-lg">
                {bounty.severity} · Trigger {bounty.requiredState}
              </span>
            </div>
            <h1 className="font-display text-[26px] sm:text-[32px] font-extrabold tracking-tight text-[#FFFBF5]">
              {bounty.title}
            </h1>
          </div>

          <div className="rounded-2xl border border-[#FB923C]/45 bg-[#170E2B]/95 px-5 py-3.5 text-[#FFFBF5] shrink-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FDBA74]">
              Escrowed Payout
            </div>
            <div className="mt-0.5 inline-flex items-center gap-2 font-mono text-[22px] font-extrabold">
              <TokenLogo token={bounty.settlementToken} size={20} />
              <span>
                {bounty.rewardUsdc.toLocaleString("en-US")} {bounty.settlementToken}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-[#C4B5E3]/20">
          {[
            { num: 1, title: "Escrow Funded", sub: `${bounty.rewardUsdc.toLocaleString("en-US")} ${bounty.settlementToken} locked` },
            { num: 2, title: "Fix Shipped", sub: `${bounty.artifactRef} on ${bounty.repoSlug}` },
            { num: 3, title: "zkTLS Attested", sub: `Confirm ${bounty.requiredState}` },
            { num: 4, title: "USDC Released", sub: bounty.status === "PAID" ? "Nullifier burned" : "Awaiting claim" },
          ].map((st) => {
            const done = stage >= st.num;
            return (
              <div
                key={st.num}
                className={`rounded-xl border p-3.5 ${
                  done
                    ? "border-[#5EEAD4]/45 bg-[#2A1952]/85"
                    : "border-[#C4B5E3]/20 bg-[#170E2B]/75"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-bold ${
                      done ? "bg-[#FB923C] text-[#180C2B]" : "bg-[#311E59] text-[#C4B5E3]"
                    }`}
                  >
                    {st.num}
                  </span>
                  <span className="text-[13.5px] font-bold text-[#FFFBF5]">{st.title}</span>
                </div>
                <div className="mt-1 text-[12px] text-[#C4B5E3] truncate">{st.sub}</div>
              </div>
            );
          })}
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-[13.5px] font-semibold ${
            banner.type === "ok"
              ? "border-[#5EEAD4]/55 bg-[#123D3E]/90 text-[#CCFBF1]"
              : "border-[#FB923C]/55 bg-[#4A2210]/85 text-[#FFEDD5]"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#5EEAD4]" />
          ) : (
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#FDBA74]" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Specification Sheet */}
          <div className="forge-glass rounded-[22px] p-6 space-y-4 shadow-lg">
            <h2 className="font-display text-[19px] font-bold text-[#FFFBF5]">
              Escrow Specification & Target Artifact
            </h2>
            <p className="text-[14px] text-[#EAE4F8]">{bounty.summary}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-xl border border-[#C4B5E3]/20 bg-[#170E2B]/85 p-3.5">
                <div className="text-[11px] font-bold uppercase text-[#C4B5E3]">
                  Sponsor Organization
                </div>
                <div className="mt-0.5 font-bold text-[#FFFBF5]">{bounty.sponsorName}</div>
                <div className="font-mono text-[11.5px] text-[#C4B5E3]">
                  {formatShortAddress(bounty.sponsorAddress)}
                </div>
              </div>
              <div className="rounded-xl border border-[#C4B5E3]/20 bg-[#170E2B]/85 p-3.5">
                <div className="text-[11px] font-bold uppercase text-[#C4B5E3]">
                  Target Repository & Artifact
                </div>
                <div className="mt-0.5 font-mono font-bold text-[#5EEAD4]">
                  {bounty.repoSlug}
                </div>
                <div className="font-mono text-[11.5px] text-[#FDBA74]">
                  {bounty.artifactRef} · Requires {bounty.requiredState}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#FB923C]/35 bg-[#160D29]/90 p-3.5 text-[#FFFBF5] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#FDBA74]">
                  Keccak256 Artifact Commitment Hash
                </div>
                <div className="mt-0.5 truncate font-mono text-[11.5px] text-[#EAE4F8]">
                  {bounty.artifactHash}
                </div>
              </div>
              <button
                type="button"
                onClick={() => doCopy(bounty.artifactHash, "artHash")}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#35205C] px-2.5 py-1 text-[11.5px] font-bold text-[#FFFBF5] hover:bg-[#FB923C] hover:text-[#180C2B] transition"
              >
                {copiedKey === "artHash" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === "artHash" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {bounty.status === "OPEN" ? (
            <div className="forge-glass-deep rounded-[22px] p-6 space-y-5 shadow-xl">
              <h2 className="font-display text-[20px] font-bold text-[#FFFBF5]">
                Verify Merge Status & Release {bounty.rewardUsdc.toLocaleString("en-US")} {bounty.settlementToken}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-bold text-[#EAE4F8] mb-1.5">
                    Contributor Payout Wallet
                  </label>
                  <input
                    type="text"
                    value={payoutWallet}
                    onChange={(e) => setPayoutWallet(e.target.value)}
                    className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[12.5px] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold text-[#EAE4F8] mb-1.5">
                    Contributor Handle (Masked Privately)
                  </label>
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[13px] outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-bold text-[#EAE4F8] mb-1.5">
                    Simulated Artifact State (Test Rejection With OPEN)
                  </label>
                  <select
                    value={simState}
                    onChange={(e) => setSimState(e.target.value)}
                    className="forge-input w-full rounded-xl px-3.5 py-2.5 font-mono text-[13.5px] font-bold outline-none"
                  >
                    <option value={bounty.requiredState}>{bounty.requiredState} (Qualifies for Payout)</option>
                    <option value="OPEN">OPEN (Unmerged, Rejected 422)</option>
                    <option value="DRAFT">DRAFT (Incomplete, Rejected 422)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleLiveClaim}
                  className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB923C] px-5 py-3.5 text-[14px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition disabled:opacity-60"
                >
                  {busy === "live" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  <span>Verify Live zkTLS Merge Proof</span>
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleSimClaim}
                  className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#5EEAD4]/50 bg-[#281648] px-5 py-3.5 text-[14px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition disabled:opacity-60"
                >
                  {busy === "sim" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Terminal className="h-4 w-4 text-[#5EEAD4]" />}
                  <span>Simulate Merged PR Proof</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="forge-glass-deep rounded-[22px] p-6 text-[#FFFBF5] space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                    Autonomous Settlement Complete
                  </div>
                  <h2 className="font-display text-[22px] font-extrabold text-[#FFFBF5]">
                    {bounty.rewardUsdc.toLocaleString("en-US")} {bounty.settlementToken} Disbursed
                  </h2>
                </div>
                <span className="rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/50 px-3 py-1 font-mono text-[12px] font-bold text-[#5EEAD4]">
                  {bounty.receipt?.receiptId || "SETTLED"}
                </span>
              </div>

              {bounty.receipt && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#C4B5E3]/25 bg-[#160D29]/90 p-4 font-mono text-[11.5px] text-[#EAE4F8] space-y-2 break-all">
                    <div>
                      <span className="text-[#C4B5E3]">contributorWallet: </span>
                      <span className="text-[#FFFBF5]">{bounty.receipt.contributorAddress}</span>
                    </div>
                    <div>
                      <span className="text-[#C4B5E3]">artifactNullifier: </span>
                      <span className="text-[#FDBA74]">{bounty.receipt.artifactNullifier}</span>
                    </div>
                    <div>
                      <span className="text-[#C4B5E3]">attestorAddress: </span>
                      <span className="text-[#5EEAD4]">{bounty.receipt.attestorAddress}</span>
                    </div>
                    <div>
                      <span className="text-[#C4B5E3]">verifiedCondition: </span>
                      {bounty.receipt.conditionSummary}
                    </div>
                    <div>
                      <span className="text-[#C4B5E3]">receiptHmac: </span>
                      <span className="text-[#DDD6FE]">{bounty.receipt.receiptSignature}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => doCopy(bounty.receipt!.artifactNullifier, "nullifier")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5E3]/35 bg-[#281648] px-3 py-1.5 text-[12px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
                    >
                      {copiedKey === "nullifier" ? <Check className="h-3.5 w-3.5 text-[#5EEAD4]" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedKey === "nullifier" ? "Copied Nullifier" : "Copy Nullifier"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => doCopy(JSON.stringify(bounty.receipt, null, 2), "receiptJson")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5E3]/35 bg-[#281648] px-3 py-1.5 text-[12px] font-bold text-[#FFFBF5] hover:border-[#5EEAD4] hover:text-[#5EEAD4] transition"
                    >
                      {copiedKey === "receiptJson" ? <Check className="h-3.5 w-3.5 text-[#5EEAD4]" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedKey === "receiptJson" ? "Copied JSON" : "Copy Receipt JSON"}</span>
                    </button>
                  </div>
                </div>
              )}

              <Link
                href={`/vault?bounty=${encodeURIComponent(bounty.id)}`}
                className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#FDBA74] hover:underline"
              >
                <Code2 className="h-4 w-4" />
                <span>Inspect On Chain BountyLatchVault Calldata</span>
              </Link>
            </div>
          )}
        </div>

        {/* Right Timeline */}
        <div className="lg:col-span-5 space-y-5">
          <div className="forge-glass rounded-[22px] p-6 space-y-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#C4B5E3]/20 pb-4">
              <div className="inline-flex items-center gap-2">
                <Fingerprint className="h-5 w-5 text-[#5EEAD4]" />
                <h2 className="font-display text-[18px] font-bold text-[#FFFBF5]">
                  Escrow Audit Trail
                </h2>
              </div>
              <span className="font-mono text-[12px] font-bold text-[#FDBA74]">
                {bounty.timeline.length} Events
              </span>
            </div>

            <div className="space-y-4">
              {bounty.timeline.map((ev, i) => (
                <div key={ev.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#331E59] border border-[#FB923C]/45 font-mono text-[11px] font-bold text-[#FDBA74]">
                      {i + 1}
                    </span>
                    {i < bounty.timeline.length - 1 && (
                      <span className="w-0.5 flex-1 bg-[#C4B5E3]/25 my-1" />
                    )}
                  </div>
                  <div className="pb-2 space-y-0.5">
                    <div className="text-[14px] font-bold text-[#FFFBF5]">{ev.title}</div>
                    <p className="text-[13px] text-[#EAE4F8]">{ev.detail}</p>
                    <div className="font-mono text-[11px] text-[#C4B5E3]">Actor: {ev.actor}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="forge-glass rounded-[22px] p-5 space-y-2 text-[13px] text-[#EAE4F8]">
            <div className="font-display font-bold text-[#FFFBF5] flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-[#5EEAD4]" />
              <span>Artifact Nullifier Replay Protection</span>
            </div>
            <p className="leading-relaxed">
              Each verified PR merge or resolved security ticket burns an
              immutable keccak256 artifact nullifier so one commit can never
              trigger duplicate payouts across bounties.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

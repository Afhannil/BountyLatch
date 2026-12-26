"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileJson,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { PlatformLogo, TokenLogo } from "@/components/PlatformMarks";
import { copyToClipboard } from "@/lib/clipboard";
import type { BountyRecord } from "@/lib/types";

interface PayoutPayload {
  nullifiers: string[];
  bounties: BountyRecord[];
}

export default function PayoutLedgerPage() {
  const [data, setData] = useState<PayoutPayload | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [inspected, setInspected] = useState<BountyRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!inspected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspected]);

  const doCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  useEffect(() => {
    fetch("/api/payouts")
      .then((r) => r.json())
      .then((d: PayoutPayload) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.bounties || []).filter((b) => {
      if (filter !== "ALL" && b.status !== filter) return false;
      if (
        q &&
        !b.id.toLowerCase().includes(q) &&
        !b.repoSlug.toLowerCase().includes(q) &&
        !b.artifactRef.toLowerCase().includes(q) &&
        !(b.receipt?.artifactNullifier || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, query, filter]);

  const exportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bountylatch-payout-ledger.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#FB923C]">
            Public Escrow Audit Registry
          </div>
          <h1 className="font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight text-[#FFFBF5]">
            Settled Bounties & Burned Nullifiers
          </h1>
          <p className="text-[15px] text-[#EAE4F8]">
            Audit every autonomous PR and security bounty payout, verify burned
            artifact nullifiers, and export CSV settlement records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-[#C4B5E3]/40 bg-[#281648]/85 px-4 py-2.5 text-[13.5px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
          >
            <FileJson className="h-4 w-4 text-[#5EEAD4]" />
            <span>Export JSON</span>
          </button>
          <a
            href="/api/payouts?format=csv"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FB923C] px-4 py-2.5 text-[13.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      <div className="forge-glass-deep rounded-[22px] p-5 text-[#FFFBF5] space-y-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-[13px] font-bold text-[#5EEAD4]">
            <ShieldCheck className="h-4.5 w-4.5" />
            <span>Burned Artifact Nullifiers (Replay Protected)</span>
          </div>
          <span className="font-mono text-[12px] text-[#C4B5E3]">
            {data?.nullifiers.length ?? 0} Recorded
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(data?.nullifiers || []).map((nf) => (
            <span
              key={nf}
              className="rounded-lg border border-[#5EEAD4]/30 bg-[#22143E] px-3 py-1 font-mono text-[11.5px] text-[#EAE4F8]"
            >
              {nf.slice(0, 18)}...{nf.slice(-8)}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C4B5E3]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bounty ID, repo, PR ref, or nullifier..."
            className="forge-input w-full rounded-xl pl-10 pr-4 py-2.5 text-[14px] outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", label: "All Bounties" },
            { id: "OPEN", label: "Open Escrow" },
            { id: "PAID", label: "Settled" },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setFilter(st.id)}
              className={`rounded-xl px-4 py-2 text-[13px] font-bold transition ${
                filter === st.id
                  ? "bg-[#FB923C] text-[#180C2B]"
                  : "forge-glass text-[#EAE4F8] hover:border-[#5EEAD4]/55"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto forge-glass rounded-[22px] shadow-xl">
        <table className="w-full min-w-[780px] text-left text-[14px]">
          <thead>
            <tr className="border-b border-[#FB923C]/20 bg-[#160D2A]/85 text-[11.5px] font-extrabold uppercase tracking-wider text-[#C4B5E3]">
              <th className="px-5 py-4">Bounty & Artifact</th>
              <th className="px-5 py-4">Repository</th>
              <th className="px-5 py-4">Reward</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C4B5E3]/15">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center font-semibold text-[#EAE4F8]">
                  Loading payout ledger...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center space-y-3">
                  <div className="font-semibold text-[#EAE4F8]">
                    No matching payout records found.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setFilter("ALL");
                    }}
                    className="rounded-xl bg-[#FB923C] px-4 py-2 text-[13px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
                  >
                    Reset Filters
                  </button>
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-[#311D57]/55 transition">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <PlatformLogo platform={b.platform} size={18} />
                      <div>
                        <Link
                          href={`/bounties/${b.id}`}
                          className="font-mono text-[13px] font-bold text-[#FDBA74] hover:underline"
                        >
                          {b.id} · {b.artifactRef}
                        </Link>
                        <div className="text-[12px] text-[#C4B5E3]">{b.platformName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] font-bold text-[#FFFBF5]">
                    {b.repoSlug}
                  </td>
                  <td className="px-5 py-4">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[14px] font-bold text-[#FFFBF5]">
                      <TokenLogo token={b.settlementToken} size={15} />
                      <span>
                        {b.rewardUsdc.toLocaleString("en-US")} {b.settlementToken}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {b.status === "OPEN" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FB923C]/20 border border-[#FB923C]/50 px-3 py-1 text-[12px] font-bold text-[#FDBA74]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Open</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/50 px-3 py-1 text-[12px] font-bold text-[#5EEAD4]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Paid</span>
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {b.receipt ? (
                      <button
                        type="button"
                        onClick={() => setInspected(b)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#5EEAD4]/40 bg-[#281648] px-3.5 py-2 text-[12.5px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#5EEAD4]" />
                        <span>Inspect Receipt</span>
                      </button>
                    ) : (
                      <Link
                        href={`/bounties/${b.id}`}
                        className="inline-flex items-center rounded-xl bg-[#FB923C] px-3.5 py-2 text-[12.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
                      >
                        Claim Room
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inspected?.receipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F071E]/80 p-4 backdrop-blur-sm"
          onClick={() => setInspected(null)}
        >
          <div
            className="forge-glass-deep w-full max-w-2xl rounded-[24px] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#C4B5E3]/25 pb-4">
              <div>
                <div className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                  Verified zkTLS Payout Receipt
                </div>
                <h2 className="font-display text-[22px] font-extrabold text-[#FFFBF5]">
                  Bounty {inspected.id} · {inspected.receipt.receiptId}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close receipt modal"
                onClick={() => setInspected(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#C4B5E3]/35 bg-[#281648] text-[#FFFBF5] hover:border-[#FB923C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#C4B5E3]/25 bg-[#150C28] p-4 font-mono text-[11.5px] text-[#EAE4F8] space-y-2 break-all">
              <div>
                <span className="text-[#C4B5E3]">artifactNullifier: </span>
                <span className="text-[#FDBA74]">{inspected.receipt.artifactNullifier}</span>
              </div>
              <div>
                <span className="text-[#C4B5E3]">contributorWallet: </span>
                {inspected.receipt.contributorAddress}
              </div>
              <div>
                <span className="text-[#C4B5E3]">attestorAddress: </span>
                <span className="text-[#5EEAD4]">{inspected.receipt.attestorAddress}</span>
              </div>
              <div>
                <span className="text-[#C4B5E3]">conditionSummary: </span>
                {inspected.receipt.conditionSummary}
              </div>
              <div>
                <span className="text-[#C4B5E3]">receiptHmac: </span>
                <span className="text-[#DDD6FE]">{inspected.receipt.receiptSignature}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => doCopy(inspected.receipt!.artifactNullifier, "modalNf")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5E3]/35 bg-[#281648] px-3.5 py-2 text-[12.5px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
              >
                {copiedKey === "modalNf" ? <Check className="h-3.5 w-3.5 text-[#5EEAD4]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === "modalNf" ? "Copied Nullifier" : "Copy Nullifier"}</span>
              </button>
              <button
                type="button"
                onClick={() => doCopy(JSON.stringify(inspected.receipt, null, 2), "modalJson")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FB923C] px-3.5 py-2 text-[12.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
              >
                {copiedKey === "modalJson" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === "modalJson" ? "Copied Receipt" : "Copy Full JSON"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

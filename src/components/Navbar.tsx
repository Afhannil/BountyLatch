"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, Plus, Wallet, X } from "lucide-react";
import { BountyLatchLogo } from "./BountyLatchLogo";
import { BaseLogo } from "./PlatformMarks";
import { useContributorSession } from "./ContributorSessionProvider";
import { formatShortAddress } from "@/lib/clipboard";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/bounties", label: "Bounty Board" },
  { href: "/fund", label: "Fund Bounty" },
  { href: "/payouts", label: "Payout Ledger" },
  { href: "/vault", label: "Escrow Vault" },
];

export function Navbar() {
  const pathname = usePathname();
  const { session, signOut } = useContributorSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [primusLive, setPrimusLive] = useState<boolean>(() =>
    Boolean((process.env.NEXT_PUBLIC_PRIMUS_APP_ID || "").trim())
  );

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/primus/status")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setPrimusLive(Boolean(d.configured)))
      .catch(() => setPrimusLive(false));
  }, []);

  return (
    <header className="sticky top-0 z-40">
      {/* Top Status Bar */}
      <div className="bg-[#160D29]/90 backdrop-blur-md text-[#FFFBF5] text-[12px] border-b border-[#FB923C]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFFBF5]">
              <span
                className={`h-2 w-2 rounded-full ${
                  primusLive
                    ? "bg-[#5EEAD4] anim-pulse-coral"
                    : "bg-[#FB923C] anim-pulse-coral"
                }`}
              />
              <span>
                {primusLive
                  ? "Primus zkTLS Live"
                  : "Local Preview Mode · Ready for Primus App Keys"}
              </span>
            </span>
            <span className="hidden sm:inline text-[#C4B5E3] font-medium">
              Platforms: GitHub · HackerOne · GitLab · Linear · Bugcrowd
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 font-mono text-[11.5px] text-[#EAE4F8]">
            <span className="text-[#FDBA74] font-semibold">Zero Invoice Payouts</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#FFFBF5]">
              <BaseLogo size={14} />
              <span>Base Escrow</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Plum Glass Navigation */}
      <div className="border-b border-[#FB923C]/20 bg-[#20133B]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="BountyLatch Home">
              <BountyLatchLogo size="md" />
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-xl px-3.5 py-2 text-[14px] font-semibold transition ${
                      active
                        ? "bg-[#37205E] text-[#FDBA74] border border-[#FB923C]/45 font-bold"
                        : "text-[#EAE4F8] hover:bg-[#2F1B52]/80 hover:text-[#FFFBF5]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:flex items-center gap-2.5">
            {session ? (
              <>
                <Link
                  href="/bounties"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#5EEAD4]/35 bg-[#2B194C]/90 px-3.5 py-2 text-[13px] font-bold text-[#FFFBF5] hover:border-[#FB923C]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#5EEAD4]" />
                  <span className="font-mono text-[12.5px]">
                    {formatShortAddress(session.address)}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  aria-label="Sign Out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#C4B5E3]/30 bg-[#2B194C]/85 text-[#EAE4F8] hover:border-[#FB923C] hover:text-[#FDBA74]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl border border-[#C4B5E3]/40 bg-[#2B194C]/85 px-4 py-2 text-[14px] font-bold text-[#FFFBF5] hover:border-[#FB923C] hover:text-[#FDBA74] transition"
                >
                  Connect Wallet
                </Link>
                <Link
                  href="/fund"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FB923C] px-4.5 py-2 text-[14px] font-extrabold text-[#180C2B] shadow-[0_6px_18px_rgba(251,146,60,0.34)] hover:bg-[#FDBA74] transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Fund Bounty</span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-[#C4B5E3]/35 bg-[#2B194C]/85 text-[#FFFBF5]"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#FB923C]/20 bg-[#1B1033]/95 backdrop-blur-xl px-4 py-4 space-y-1.5 shadow-xl">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-xl px-4 py-2.5 text-[15px] font-bold ${
                    active
                      ? "bg-[#37205E] text-[#FDBA74]"
                      : "text-[#EAE4F8] hover:bg-[#2F1B52]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-3 border-t border-[#FB923C]/20 flex items-center gap-2">
              {session ? (
                <>
                  <div className="flex-1 inline-flex items-center gap-2 rounded-xl border border-[#5EEAD4]/35 bg-[#2B194C] px-3 py-2 font-mono text-[13px] text-[#FFFBF5]">
                    <Wallet className="h-4 w-4 text-[#FB923C]" />
                    <span>{formatShortAddress(session.address)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setMenuOpen(false);
                    }}
                    className="rounded-xl border border-[#C4B5E3]/35 px-4 py-2 text-[14px] font-bold text-[#FFFBF5]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center rounded-xl border border-[#C4B5E3]/40 bg-[#2B194C] px-4 py-2.5 text-[14px] font-bold text-[#FFFBF5]"
                  >
                    Connect
                  </Link>
                  <Link
                    href="/fund"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center rounded-xl bg-[#FB923C] px-4 py-2.5 text-[14px] font-extrabold text-[#180C2B]"
                  >
                    Fund Bounty
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

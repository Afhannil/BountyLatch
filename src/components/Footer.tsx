import Link from "next/link";
import { BountyLatchLogo } from "./BountyLatchLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#FB923C]/25 bg-[#160D2A]/92 backdrop-blur-xl text-[#FFFBF5]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-center">
          <div className="md:col-span-4 space-y-3.5">
            <BountyLatchLogo size="md" />
            <p className="max-w-xs text-[14px] leading-relaxed text-[#D7CEEE]">
              Autonomous open source PR and security bug bounty escrow settled
              in USDC on Base via zero knowledge merge attestations.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[13.5px] font-semibold text-[#EAE4F8]">
              <Link href="/bounties" className="hover:text-[#FDBA74] transition">
                Bounty Board
              </Link>
              <Link href="/fund" className="hover:text-[#FDBA74] transition">
                Fund Bounty
              </Link>
              <Link href="/payouts" className="hover:text-[#FDBA74] transition">
                Payout Ledger
              </Link>
              <Link href="/vault" className="hover:text-[#FDBA74] transition">
                Escrow Vault
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col items-start md:items-center justify-center">
            <a
              href="https://primuslabs.xyz"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Primus Labs"
              className="group inline-flex items-center gap-4 rounded-2xl border border-[#FB923C]/35 bg-[#281748]/90 px-6 py-3.5 shadow-lg transition hover:-translate-y-0.5 hover:border-[#5EEAD4]"
            >
              <img
                src="/images/primus-icon.png"
                alt="Primus Labs"
                className="h-12 w-12 shrink-0 rounded-full object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <div className="flex flex-col leading-none">
                <span className="font-display text-[24px] font-bold tracking-tight text-[#FFFBF5]">
                  Primus <span className="text-[#FF6A2B]">Labs</span>
                </span>
                <span className="mt-1 text-[12px] font-semibold tracking-wide text-[#C4B5E3]">
                  zkTLS Verification Network
                </span>
              </div>
            </a>
          </div>

          <div className="md:col-span-3 flex items-center justify-start md:justify-end">
            <div className="flex items-center gap-2.5">
              <a
                href="https://x.com/primus_labs"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                title="X"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#C4B5E3]/30 bg-[#281748] text-[#FFFBF5] transition hover:-translate-y-0.5 hover:border-[#FB923C] hover:bg-[#FB923C] hover:text-[#180C2B]"
              >
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://discord.com/invite/pdrNxRrApX"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Discord"
                title="Discord"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#C4B5E3]/30 bg-[#281748] text-[#FFFBF5] transition hover:-translate-y-0.5 hover:border-[#5865F2] hover:bg-[#5865F2]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              </a>
              <a
                href="https://medium.com/@primuslabs"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Medium"
                title="Medium"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#C4B5E3]/30 bg-[#281748] text-[#FFFBF5] transition hover:-translate-y-0.5 hover:border-[#FB923C] hover:bg-[#FB923C] hover:text-[#180C2B]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" />
                </svg>
              </a>
              <a
                href="https://github.com/primus-labs"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                title="GitHub"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#C4B5E3]/30 bg-[#281748] text-[#FFFBF5] transition hover:-translate-y-0.5 hover:border-[#FB923C] hover:bg-[#FB923C] hover:text-[#180C2B]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[#FB923C]/20 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#C4B5E3]">
          <p>BountyLatch 2026. Autonomous Open Source & Security Bounty Escrow.</p>
          <p className="font-mono text-[12px] text-[#D7CEEE]">
            Zero Knowledge Merge Settlement on Base
          </p>
        </div>
      </div>
    </footer>
  );
}

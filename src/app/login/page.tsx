"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Wallet,
} from "lucide-react";
import { BountyLatchLogo } from "@/components/BountyLatchLogo";
import { WalletLogo, type WalletBrandId } from "@/components/PlatformMarks";
import { useContributorSession } from "@/components/ContributorSessionProvider";

type Tab = "wallet" | "address" | "email";

interface Eip1193Provider {
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  isOkxWallet?: boolean;
  request: (args: { method: string }) => Promise<string[]>;
}

interface Eip6963Detail {
  info: { uuid: string; name: string; rdns: string };
  provider: Eip1193Provider;
}

const SAMPLE_CONTRIBUTOR_ADDR = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

const WALLETS: Array<{ id: WalletBrandId; name: string; label: string; rdns: string }> = [
  { id: "metamask", name: "MetaMask", label: "Popular", rdns: "io.metamask" },
  { id: "rabby", name: "Rabby Wallet", label: "DeFi", rdns: "io.rabby" },
  { id: "okx", name: "OKX Wallet", label: "Exchange", rdns: "com.okex.wallet" },
  { id: "coinbase", name: "Coinbase", label: "Smart", rdns: "com.coinbase.wallet" },
];

export default function LoginPage() {
  const router = useRouter();
  const { session, signIn, signOut } = useContributorSession();
  const [tab, setTab] = useState<Tab>("wallet");
  const [nameInput, setNameInput] = useState("");
  const [addrInput, setAddrInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [busy, setBusy] = useState<WalletBrandId | null>(null);
  const [providers, setProviders] = useState<Eip6963Detail[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const found: Eip6963Detail[] = [];
    const onAnnounce = (ev: Event) => {
      const c = ev as CustomEvent<Eip6963Detail>;
      if (c.detail?.info?.uuid && !found.some((x) => x.info.uuid === c.detail.info.uuid)) {
        found.push(c.detail);
        setProviders([...found]);
      }
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
  }, []);

  const connectWallet = async (brand: WalletBrandId) => {
    setError(null);
    setBusy(brand);
    try {
      const meta = WALLETS.find((w) => w.id === brand);
      const matched = meta
        ? providers.find((p) => p.info.rdns.toLowerCase().includes(meta.rdns))
        : undefined;
      const win = window as unknown as {
        ethereum?: Eip1193Provider;
        okxwallet?: Eip1193Provider;
      };
      const prov =
        matched?.provider ??
        (brand === "okx" && win.okxwallet ? win.okxwallet : win.ethereum ?? null);

      if (!prov) {
        setError(
          `${meta?.name || "Wallet"} extension is not detected. Use Address, Email, or the sample contributor wallet below.`
        );
        setBusy(null);
        return;
      }

      const accounts = await prov.request({ method: "eth_requestAccounts" });
      if (!accounts?.length) {
        setError("Wallet connection canceled.");
        setBusy(null);
        return;
      }

      signIn({
        address: accounts[0],
        displayName: `${meta?.name || "Wallet"} Contributor`,
        authMethod: "wallet",
        signedInAt: Date.now(),
      });
      router.push("/bounties");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect wallet.");
    } finally {
      setBusy(null);
    }
  };

  const submitAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = addrInput.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      setError("Enter a valid 42 character EVM wallet address starting with 0x.");
      return;
    }
    signIn({
      address: trimmed,
      displayName: nameInput.trim() || "Core Contributor",
      authMethod: "address",
      signedInAt: Date.now(),
    });
    router.push("/bounties");
  };

  const submitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const mail = emailInput.trim();
    if (!mail || !mail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    const bound =
      addrInput.trim() && /^0x[a-fA-F0-9]{40}$/.test(addrInput.trim())
        ? addrInput.trim()
        : SAMPLE_CONTRIBUTOR_ADDR;
    signIn({
      address: bound,
      displayName: nameInput.trim() || mail.split("@")[0],
      email: mail,
      authMethod: "email",
      signedInAt: Date.now(),
    });
    router.push("/bounties");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 forge-glass-deep rounded-[26px] p-8 sm:p-10 text-[#FFFBF5] flex flex-col justify-between space-y-8 shadow-xl">
          <div className="space-y-5">
            <BountyLatchLogo size="lg" />
            <h1 className="font-display text-[30px] font-extrabold leading-tight text-[#FFFBF5]">
              Connect Contributor Wallet
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#EAE4F8]">
              Sign in with your EVM address to prove merged GitHub PRs or
              resolved security reports via Primus zkTLS and receive instant
              USDC payouts on Base.
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              "Instant zero fee USDC claims straight from Base escrow",
              "Zero GitHub personal access tokens or private logs shared",
              "Sample contributor wallet ready for bounty BL9001",
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-[13.5px] text-[#EAE4F8]">
                <Check className="h-4.5 w-4.5 shrink-0 text-[#5EEAD4] mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 forge-glass rounded-[26px] p-7 sm:p-10 shadow-xl space-y-6">
          <div>
            <h2 className="font-display text-[24px] font-extrabold text-[#FFFBF5]">
              Choose Sign In Method
            </h2>
            <p className="mt-1 text-[14px] text-[#C4B5E3]">
              Connect a browser wallet, paste an EVM address, or link an email profile.
            </p>
          </div>

          {session && (
            <div className="rounded-2xl border border-[#5EEAD4]/35 bg-[#20123A]/85 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold text-[#5EEAD4]">
                  Connected Contributor Session
                </div>
                <div className="truncate font-mono text-[12.5px] text-[#FFFBF5]">
                  {session.address}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/bounties"
                  className="rounded-xl bg-[#FB923C] px-3.5 py-2 text-[12.5px] font-extrabold text-[#180C2B]"
                >
                  Bounty Board
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-xl border border-[#C4B5E3]/35 bg-[#2B194C] px-3 py-2 text-[12.5px] font-bold text-[#EAE4F8]"
                >
                  Switch
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#C4B5E3]/25 bg-[#170E2B]/80 p-1.5">
            {[
              { id: "wallet" as const, label: "Wallet", icon: Wallet },
              { id: "address" as const, label: "Address", icon: KeyRound },
              { id: "email" as const, label: "Email", icon: Mail },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[13px] font-bold transition ${
                    tab === item.id
                      ? "bg-[#FB923C] text-[#180C2B]"
                      : "text-[#EAE4F8] hover:text-[#FFFBF5]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FB7185]/45 bg-[#4C1124]/85 px-4 py-3 text-[13px] font-semibold text-[#FFE4E6]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FDA4AF]" />
              <span>{error}</span>
            </div>
          )}

          {tab === "wallet" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WALLETS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => connectWallet(w.id)}
                    className="flex items-center gap-3 rounded-2xl border border-[#C4B5E3]/25 bg-[#20123A]/85 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#FB923C] hover:bg-[#2F1B52]"
                  >
                    <WalletLogo brand={w.id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[14.5px] font-bold text-[#FFFBF5]">
                          {w.name}
                        </span>
                        {busy === w.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FB923C]" />
                        )}
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-semibold text-[#C4B5E3]">
                        {w.label}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  signIn({
                    address: SAMPLE_CONTRIBUTOR_ADDR,
                    displayName: "Core Contributor",
                    handle: "afhamdev",
                    authMethod: "address",
                    signedInAt: Date.now(),
                  });
                  router.push("/bounties/BL9001");
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FB923C] px-5 py-3.5 text-[14.5px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition shadow-md"
              >
                <span>Continue With Sample Contributor Wallet</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {tab === "address" && (
            <form onSubmit={submitAddress} className="space-y-4">
              <div>
                <label className="block text-[13px] font-bold text-[#FFFBF5] mb-1.5">
                  Developer Name or Handle
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Core Contributor"
                  className="forge-input w-full rounded-xl px-4 py-3 text-[14px] outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13px] font-bold text-[#FFFBF5]">
                    EVM Payout Address
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddrInput(SAMPLE_CONTRIBUTOR_ADDR)}
                    className="text-[12px] font-bold text-[#FDBA74] hover:underline"
                  >
                    Fill Sample
                  </button>
                </div>
                <input
                  type="text"
                  value={addrInput}
                  onChange={(e) => setAddrInput(e.target.value)}
                  placeholder="0x71C7656EC7ab88b098defB751B7401B5f6d8976F"
                  className="forge-input w-full rounded-xl px-4 py-3 font-mono text-[13px] outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FB923C] px-6 py-3.5 text-[15px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
              >
                <span>Enter Bounty Board</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {tab === "email" && (
            <form onSubmit={submitEmail} className="space-y-4">
              <div>
                <label className="block text-[13px] font-bold text-[#FFFBF5] mb-1.5">
                  Developer or Team Name
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Security Researcher"
                  className="forge-input w-full rounded-xl px-4 py-3 text-[14px] outline-none"
                />
              </div>
              <div>
                <label className="block text-[13px] font-bold text-[#FFFBF5] mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="builder@protocol.org"
                  className="forge-input w-full rounded-xl px-4 py-3 text-[14px] outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FB923C] px-6 py-3.5 text-[15px] font-extrabold text-[#180C2B] hover:bg-[#FDBA74] transition"
              >
                <span>Continue to Bounty Board</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          <div className="flex items-center gap-2 rounded-2xl border border-[#C4B5E3]/25 bg-[#170E2B]/75 px-4 py-3 text-[12.5px] text-[#D7CEEE]">
            <Lock className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
            <span>
              Your session remains local inside your browser. BountyLatch never
              stores GitHub cookies or private keys.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

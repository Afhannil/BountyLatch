import React from "react";
import type { BountyPlatformId } from "@/lib/types";

export function PlatformLogo({
  platform,
  size = 20,
}: {
  platform: BountyPlatformId;
  size?: number;
}) {
  const map: Record<BountyPlatformId, { src: string; alt: string }> = {
    github: { src: "/images/platforms/github.svg", alt: "GitHub" },
    gitlab: { src: "/images/platforms/gitlab.svg", alt: "GitLab" },
    hackerone: { src: "/images/platforms/hackerone.svg", alt: "HackerOne" },
    linear: { src: "/images/platforms/linear.svg", alt: "Linear" },
    bugcrowd: { src: "/images/platforms/bugcrowd.svg", alt: "Bugcrowd" },
  };
  const item = map[platform] || map.github;
  return (
    <img
      src={item.src}
      alt={item.alt}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
    />
  );
}

export function TokenLogo({
  token = "USDC",
  size = 18,
}: {
  token?: "USDC" | "USDT";
  size?: number;
}) {
  const src = token === "USDT" ? "/images/tokens/usdt.svg" : "/images/tokens/usdc.svg";
  return (
    <img
      src={src}
      alt={token}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full object-contain"
    />
  );
}

export function BaseLogo({ size = 16 }: { size?: number }) {
  return (
    <img
      src="/images/tokens/base.png"
      alt="Base"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full object-contain"
    />
  );
}

export type WalletBrandId = "metamask" | "rabby" | "okx" | "coinbase";

export function WalletLogo({ brand }: { brand: WalletBrandId }) {
  const meta: Record<WalletBrandId, { src: string; alt: string; frame: string; flush: boolean }> = {
    metamask: {
      src: "/images/wallets/metamask.svg",
      alt: "MetaMask",
      frame: "bg-[#FFFBF5] border-[#FB923C]/40",
      flush: false,
    },
    rabby: {
      src: "/images/wallets/rabby.svg",
      alt: "Rabby Wallet",
      frame: "bg-[#FFFBF5] border-[#FB923C]/40",
      flush: false,
    },
    okx: {
      src: "/images/wallets/okx.svg",
      alt: "OKX Wallet",
      frame: "bg-[#0F172A] border-[#C4B5E3]/35",
      flush: true,
    },
    coinbase: {
      src: "/images/wallets/coinbase.svg",
      alt: "Coinbase Wallet",
      frame: "bg-[#0052FF] border-[#0052FF]",
      flush: true,
    },
  };

  const item = meta[brand];
  return (
    <span
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border overflow-hidden ${item.frame} ${
        item.flush ? "p-0" : "p-1.5"
      }`}
    >
      <img
        src={item.src}
        alt={item.alt}
        className={item.flush ? "h-full w-full object-cover" : "h-full w-full object-contain"}
      />
    </span>
  );
}

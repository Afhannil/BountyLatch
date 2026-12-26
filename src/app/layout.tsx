import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ContributorSessionProvider } from "@/components/ContributorSessionProvider";
import { ForgeBackdrop } from "@/components/ForgeBackdrop";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-mono",
});

export const metadata: Metadata = {
  title: "BountyLatch · Autonomous PR and Bug Bounty Escrow on Primus zkTLS",
  description:
    "Fund escrowed USDC bounties for GitHub, GitLab, HackerOne, Linear, and Bugcrowd. Contributors prove merged PRs or resolved bugs via Primus zkTLS for instant Base payouts.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmMono.variable}`}>
      <body className="min-h-screen flex flex-col relative bg-[#1B1130] text-[#FFFBF5]">
        <ForgeBackdrop />
        <ContributorSessionProvider>
          <div className="relative z-10 flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </ContributorSessionProvider>
      </body>
    </html>
  );
}

import {
  AbiCoder,
  Wallet,
  getAddress,
  keccak256,
  solidityPackedKeccak256,
  toUtf8Bytes,
  verifyMessage,
} from "ethers";
import type { PrimusAttestation } from "./types";

export const OFFICIAL_PRIMUS_ATTESTOR =
  "0x5Ed3176045F68617B0958a61ac1868875C98C14d";

export function normalizePrivateKey(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]{1,64}$/.test(cleaned)) return null;
  return "0x" + cleaned.padStart(64, "0");
}

export function normalizeAddressSafe(addr: string): string {
  return getAddress(addr.trim().toLowerCase());
}

export function getPrimusConfigStatus() {
  const appId = (
    process.env.PRIMUS_APP_ID ||
    process.env.NEXT_PUBLIC_PRIMUS_APP_ID ||
    ""
  ).trim();
  const normalizedSecret = normalizePrivateKey(process.env.PRIMUS_APP_SECRET);

  let derivedAddress: string | null = null;
  let keypairMatches = false;
  if (normalizedSecret) {
    try {
      derivedAddress = new Wallet(normalizedSecret).address;
      keypairMatches =
        Boolean(appId) && derivedAddress.toLowerCase() === appId.toLowerCase();
    } catch {
      derivedAddress = null;
    }
  }

  return {
    configured: Boolean(appId && normalizedSecret && keypairMatches),
    hasAppId: Boolean(appId),
    hasAppSecret: Boolean(normalizedSecret),
    keypairMatches,
    appId: appId || null,
    defaultBountyTemplateId:
      (process.env.NEXT_PUBLIC_BOUNTY_TEMPLATE_ID || "").trim() ||
      "369e1db8-47c9-4dc6-85b5-037cd02d3383",
  };
}

export async function signPrimusRequestServer(signParams: string): Promise<string> {
  const cfg = getPrimusConfigStatus();
  const secret = normalizePrivateKey(process.env.PRIMUS_APP_SECRET);
  if (!cfg.configured || !secret) {
    throw new Error(
      "Primus server credentials are not configured yet. Add PRIMUS_APP_ID and PRIMUS_APP_SECRET to enable live zkTLS signing."
    );
  }

  const wallet = new Wallet(secret);
  const digest = keccak256(toUtf8Bytes(signParams));
  const signature = await wallet.signMessage(digest);

  return JSON.stringify({
    signParams,
    appSignature: signature,
  });
}

function encodeRequest(req: PrimusAttestation["request"]): string {
  return solidityPackedKeccak256(
    ["string", "string", "string", "string"],
    [req.url || "", req.header || "", req.method || "", req.body || ""]
  );
}

function encodeResponseResolves(
  resolves: PrimusAttestation["reponseResolve"]
): string {
  const hashes = (resolves || []).map((r) =>
    solidityPackedKeccak256(
      ["string", "string", "string"],
      [r.keyName || "", r.parseType || "", r.parsePath || ""]
    )
  );
  return AbiCoder.defaultAbiCoder().encode(["bytes32[]"], [hashes]);
}

export function hashAttestationCanonical(att: PrimusAttestation): string {
  const recipient = normalizeAddressSafe(att.recipient);
  const tsNum = Number(att.timestamp);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    throw new Error("Invalid attestation timestamp.");
  }
  const reqHash = encodeRequest(att.request);
  const respHash = keccak256(encodeResponseResolves(att.reponseResolve));

  return solidityPackedKeccak256(
    ["address", "bytes32", "bytes32", "string", "string", "uint64", "string"],
    [
      recipient,
      reqHash,
      respHash,
      att.data || "",
      att.attConditions || "",
      BigInt(Math.trunc(tsNum)),
      att.additionParams || "",
    ]
  );
}

export function verifyPrimusAttestationSignature(att: PrimusAttestation): {
  valid: boolean;
  recoveredAddress: string | null;
  reason?: string;
} {
  try {
    if (!att.signatures?.length) {
      return { valid: false, recoveredAddress: null, reason: "Missing attestor signature." };
    }
    const officialAttestor = normalizeAddressSafe(OFFICIAL_PRIMUS_ATTESTOR);
    if (att.attestors?.[0]?.attestorAddr) {
      const declared = normalizeAddressSafe(att.attestors[0].attestorAddr);
      if (declared.toLowerCase() !== officialAttestor.toLowerCase()) {
        return {
          valid: false,
          recoveredAddress: null,
          reason: "Untrusted attestor address. Only the official Primus attestor is accepted.",
        };
      }
    }

    const digest = hashAttestationCanonical(att);
    const sig = att.signatures[0];
    const recovered = verifyMessage(digest, sig);

    if (recovered.toLowerCase() !== officialAttestor.toLowerCase()) {
      return {
        valid: false,
        recoveredAddress: recovered,
        reason: "Primus attestor ECDSA signature verification failed.",
      };
    }

    return { valid: true, recoveredAddress: recovered };
  } catch (err) {
    return {
      valid: false,
      recoveredAddress: null,
      reason: err instanceof Error ? err.message : "Malformed attestation signature.",
    };
  }
}

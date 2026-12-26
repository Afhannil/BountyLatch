import {
  Interface,
  getAddress,
  keccak256,
  parseUnits,
  solidityPackedKeccak256,
  toUtf8Bytes,
} from "ethers";
import type { BountyPlatformId, PrimusAttestation } from "./types";

export function computeClientArtifactNullifier(params: {
  platform: BountyPlatformId;
  repoSlug: string;
  artifactRef: string;
  bountyNumericId: number;
}): string {
  return solidityPackedKeccak256(
    ["string", "string", "string", "uint256"],
    [
      params.platform.toLowerCase(),
      params.repoSlug.trim().toLowerCase(),
      params.artifactRef.trim().toUpperCase(),
      BigInt(params.bountyNumericId),
    ]
  );
}

export const BASE_NETWORKS = {
  baseSepolia: {
    name: "Base Sepolia",
    chainId: 84532,
    primusVerifierAddress: "0x1Ad7fD53206fDc3979C672C0466A1c48AF47B431",
    usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    explorerBase: "https://sepolia.basescan.org",
  },
  baseMainnet: {
    name: "Base Mainnet",
    chainId: 8453,
    primusVerifierAddress: "0xCE7cefB3B5A7eB44B59F60327A53c9Ce53B0afdE",
    usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    explorerBase: "https://basescan.org",
  },
};

const BOUNTY_VAULT_ABI = [
  "function fundBounty(address token, uint256 rewardAmount, bytes32 platformHash, bytes32 repoHash, bytes32 artifactHash, uint64 expiryTimestamp) returns (uint256)",
  "function claimMergedBounty(uint256 bountyId, bytes32 artifactNullifier, (address recipient, (string url, string header, string method, string body) request, (string keyName, string parseType, string parsePath)[] reponseResolve, string data, string attConditions, uint64 timestamp, string additionParams, (address attestorAddr, string url)[] attestors, bytes[] signatures) attestation)",
  "function refundExpiredBounty(uint256 bountyId)",
];

const vaultIface = new Interface(BOUNTY_VAULT_ABI);

export function encodeFundBountyCalldata(params: {
  tokenAddress: string;
  rewardUsdc: number;
  platform: BountyPlatformId;
  repoHash: string;
  artifactHash: string;
  expiryTimestamp: number;
}): string {
  return vaultIface.encodeFunctionData("fundBounty", [
    getAddress(params.tokenAddress.toLowerCase()),
    parseUnits(String(params.rewardUsdc), 6),
    keccak256(toUtf8Bytes(params.platform)),
    params.repoHash,
    params.artifactHash,
    BigInt(params.expiryTimestamp),
  ]);
}

export function encodeClaimBountyCalldata(params: {
  numericBountyId: number;
  artifactNullifier: string;
  attestation: PrimusAttestation;
}): string {
  const att = params.attestation;
  return vaultIface.encodeFunctionData("claimMergedBounty", [
    BigInt(params.numericBountyId),
    params.artifactNullifier,
    {
      recipient: getAddress(att.recipient.toLowerCase()),
      request: {
        url: att.request.url,
        header: att.request.header,
        method: att.request.method,
        body: att.request.body,
      },
      reponseResolve: att.reponseResolve,
      data: att.data,
      attConditions: att.attConditions,
      timestamp: BigInt(att.timestamp),
      additionParams: att.additionParams,
      attestors: att.attestors.map((a) => ({
        attestorAddr: getAddress(a.attestorAddr.toLowerCase()),
        url: a.url,
      })),
      signatures: att.signatures,
    },
  ]);
}

export function encodeRefundBountyCalldata(numericBountyId: number): string {
  return vaultIface.encodeFunctionData("refundExpiredBounty", [
    BigInt(numericBountyId),
  ]);
}

export const BOUNTY_VAULT_SOLIDITY = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IPrimusZKTLS, Attestation} from "@primuslabs/zktls-contracts/src/IPrimusZKTLS.sol";

interface IERC20 {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

contract BountyLatchVault {
    enum BountyState { OPEN, PAID, REFUNDED }

    struct EscrowedBounty {
        address sponsor;
        address settlementToken;
        uint256 rewardAmount;
        bytes32 platformHash;
        bytes32 repoHash;
        bytes32 artifactHash;
        uint64 expiryTimestamp;
        BountyState state;
    }

    IPrimusZKTLS public immutable primusVerifier;
    uint256 public constant MAX_ATTESTATION_AGE = 15 minutes;
    uint256 public nextBountyId = 9001;
    uint256 public totalLockedBounties;

    mapping(uint256 => EscrowedBounty) public bounties;
    mapping(bytes32 => bool) public usedArtifactNullifiers;
    mapping(bytes32 => bool) public usedAttestations;

    event BountyFunded(
        uint256 indexed bountyId,
        address indexed sponsor,
        address indexed token,
        uint256 rewardAmount,
        bytes32 repoHash,
        bytes32 artifactHash
    );
    event BountyClaimed(
        uint256 indexed bountyId,
        address indexed contributor,
        bytes32 indexed artifactNullifier,
        uint256 rewardAmount
    );
    event BountyRefunded(uint256 indexed bountyId, address indexed sponsor, uint256 rewardAmount);

    error InvalidToken();
    error ZeroAmount();
    error InvalidExpiry();
    error BountyNotOpen();
    error BountyExpired();
    error BountyStillActive();
    error UnauthorizedCaller();
    error StaleAttestation();
    error ReplayDetected();
    error TokenTransferFailed();

    constructor(address _primusVerifier) {
        require(_primusVerifier != address(0), "Invalid Primus verifier");
        primusVerifier = IPrimusZKTLS(_primusVerifier);
    }

    function fundBounty(
        address token,
        uint256 rewardAmount,
        bytes32 platformHash,
        bytes32 repoHash,
        bytes32 artifactHash,
        uint64 expiryTimestamp
    ) external returns (uint256 bountyId) {
        if (token == address(0)) revert InvalidToken();
        if (rewardAmount == 0) revert ZeroAmount();
        if (expiryTimestamp <= block.timestamp) revert InvalidExpiry();
        if (!IERC20(token).transferFrom(msg.sender, address(this), rewardAmount)) {
            revert TokenTransferFailed();
        }
        bountyId = nextBountyId++;
        totalLockedBounties += rewardAmount;
        bounties[bountyId] = EscrowedBounty(
            msg.sender, token, rewardAmount, platformHash, repoHash, artifactHash, expiryTimestamp, BountyState.OPEN
        );
        emit BountyFunded(bountyId, msg.sender, token, rewardAmount, repoHash, artifactHash);
    }

    function claimMergedBounty(
        uint256 bountyId,
        bytes32 artifactNullifier,
        Attestation calldata attestation
    ) external {
        EscrowedBounty storage item = bounties[bountyId];
        if (item.state != BountyState.OPEN) revert BountyNotOpen();
        if (block.timestamp > item.expiryTimestamp) revert BountyExpired();
        if (msg.sender == item.sponsor) revert UnauthorizedCaller();
        if (attestation.recipient != msg.sender) revert UnauthorizedCaller();
        uint256 attSec = attestation.timestamp > 1e12 ? attestation.timestamp / 1000 : attestation.timestamp;
        if (attSec > block.timestamp + 2 minutes || block.timestamp > attSec + MAX_ATTESTATION_AGE) {
            revert StaleAttestation();
        }
        bytes32 attHash = keccak256(abi.encode(attestation));
        if (usedAttestations[attHash] || usedArtifactNullifiers[artifactNullifier]) revert ReplayDetected();

        primusVerifier.verifyAttestation(attestation);

        usedAttestations[attHash] = true;
        usedArtifactNullifiers[artifactNullifier] = true;
        item.state = BountyState.PAID;
        totalLockedBounties -= item.rewardAmount;
        if (!IERC20(item.settlementToken).transfer(msg.sender, item.rewardAmount)) {
            revert TokenTransferFailed();
        }
        emit BountyClaimed(bountyId, msg.sender, artifactNullifier, item.rewardAmount);
    }

    function refundExpiredBounty(uint256 bountyId) external {
        EscrowedBounty storage item = bounties[bountyId];
        if (item.state != BountyState.OPEN) revert BountyNotOpen();
        if (msg.sender != item.sponsor) revert UnauthorizedCaller();
        if (block.timestamp <= item.expiryTimestamp) revert BountyStillActive();
        item.state = BountyState.REFUNDED;
        totalLockedBounties -= item.rewardAmount;
        if (!IERC20(item.settlementToken).transfer(item.sponsor, item.rewardAmount)) {
            revert TokenTransferFailed();
        }
        emit BountyRefunded(bountyId, item.sponsor, item.rewardAmount);
    }
}`;

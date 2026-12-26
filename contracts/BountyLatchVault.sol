// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IPrimusZKTLS, Attestation} from "@primuslabs/zktls-contracts/src/IPrimusZKTLS.sol";

interface IERC20 {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

/**
 * @title BountyLatchVault
 * @notice Autonomous open source PR and security bug bounty escrow powered by Primus zkTLS on Base.
 * @dev Maintainers lock ERC20 USDC or USDT against a specific repository and issue or advisory hash.
 *      When GitHub, GitLab, HackerOne, Linear, or Bugcrowd confirms a merged PR or resolved report,
 *      the contributor submits a Primus zkTLS attestation directly on chain to unlock the bounty
 *      atomically with dual nullifier replay protection and zero manual finance approvals.
 */
contract BountyLatchVault {
    enum BountyState {
        OPEN,
        PAID,
        REFUNDED
    }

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

        bounties[bountyId] = EscrowedBounty({
            sponsor: msg.sender,
            settlementToken: token,
            rewardAmount: rewardAmount,
            platformHash: platformHash,
            repoHash: repoHash,
            artifactHash: artifactHash,
            expiryTimestamp: expiryTimestamp,
            state: BountyState.OPEN
        });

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

        uint256 attSec = attestation.timestamp > 1e12
            ? attestation.timestamp / 1000
            : attestation.timestamp;
        if (attSec > block.timestamp + 2 minutes || block.timestamp > attSec + MAX_ATTESTATION_AGE) {
            revert StaleAttestation();
        }

        bytes32 attHash = keccak256(abi.encode(attestation));
        if (usedAttestations[attHash] || usedArtifactNullifiers[artifactNullifier]) {
            revert ReplayDetected();
        }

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
}

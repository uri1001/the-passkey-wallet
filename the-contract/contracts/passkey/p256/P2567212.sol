// SPDX-License-Identifier: MIT
pragma solidity 0.8.21;

/**
 * RIP-7212 Precompile Version of P256 Library
 *
 * This is a copy of P256.sol from lib/p256-verifier with ONE change:
 * The VERIFIER address points to the RIP-7212 precompile instead of the fallback contract.
 *
 * RIP-7212 Precompile:
 * - Address: 0x0000000000000000000000000000000000000100
 * - Gas cost: ~3,450 (vs ~330,000 for fallback)
 * - Available on: Polygon PoS, Polygon Amoy, future OP Stack chains
 *
 * IMPORTANT: All other code is IDENTICAL to P256.sol to ensure correctness.
 *
 * Use Cases:
 * - Production on RIP-7212 networks: Use P2567212.sol (cheap precompile)
 * - Production on other networks: Use P256.sol (fallback contract)
 * - Testing with precompile: Use P2567212.sol + fork Polygon Amoy
 *
 * Reference: https://eips.ethereum.org/RIPS/rip-7212
 */
library P2567212 {
    // RIP-7212 precompile address (standardized across all implementations)
    address constant VERIFIER = 0x0000000000000000000000000000000000000100;

    function verifySignatureAllowMalleability(
        bytes32 message_hash,
        uint256 r,
        uint256 s,
        uint256 x,
        uint256 y
    ) internal view returns (bool) {
        bytes memory args = abi.encode(message_hash, r, s, x, y);
        (bool success, bytes memory ret) = VERIFIER.staticcall(args);
        assert(success); // never reverts, always returns 0 or 1

        return abi.decode(ret, (uint256)) == 1;
    }

    /// P256 curve order n/2 for malleability check
    uint256 constant P256_N_DIV_2 =
        57896044605178124381348723474703786764998477612067880171211129530534256022184;

    function verifySignature(
        bytes32 message_hash,
        uint256 r,
        uint256 s,
        uint256 x,
        uint256 y
    ) internal view returns (bool) {
        // check for signature malleability
        if (s > P256_N_DIV_2) {
            return false;
        }

        return verifySignatureAllowMalleability(message_hash, r, s, x, y);
    }
}

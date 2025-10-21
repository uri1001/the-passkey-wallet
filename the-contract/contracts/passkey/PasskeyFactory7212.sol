// SPDX-License-Identifier: MIT
pragma solidity 0.8.21;

import {PasskeyWallet7212} from "./PasskeyWallet7212.sol";

/**
 * @title PasskeyFactory7212
 * @notice RIP-7212 Precompile Version - Factory for cheap passkey wallets
 * @dev Deploys PasskeyWallet7212 instances (uses RIP-7212 precompile)
 *
 * IDENTICAL to PasskeyFactory.sol except deploys PasskeyWallet7212.
 *
 * Use on RIP-7212 networks for 100x cheaper signature verification.
 */
contract PasskeyFactory7212 {
    /*//////////////////////////////////////////////////////////////
                            CUSTOM ERRORS
    //////////////////////////////////////////////////////////////*/

    /// @notice Thrown when attempting to deploy a wallet that already exists
    /// @param existingWallet The address of the existing wallet
    error WalletAlreadyExists(address existingWallet);

    /// @notice Thrown when public key is not a valid P-256 curve point
    /// @dev Prevents deployment with invalid keys that would brick the wallet
    error InvalidPublicKey();

    /*//////////////////////////////////////////////////////////////
                            EVENTS
    //////////////////////////////////////////////////////////////*/

    /// @notice Emitted when a wallet is created
    event WalletCreated(
        address indexed wallet,
        uint256 publicKeyX,
        uint256 publicKeyY,
        address indexed creator
    );

    /*//////////////////////////////////////////////////////////////
                        P-256 CURVE CONSTANTS
    //////////////////////////////////////////////////////////////*/

    /// @dev P-256 curve parameters for public key validation
    /// @dev These constants verify points lie on the curve: y² = x³ + ax + b (mod p)
    uint256 private constant P256_P =
        0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF;
    uint256 private constant P256_A =
        0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFC;
    uint256 private constant P256_B =
        0x5AC635D8AA3A93E7B3EBBD55769886BC651D06B0CC53B0F63BCE3C3E27D2604B;

    /**
     * @notice Create a new PasskeyWallet
     * @param publicKeyX P-256 public key X coordinate
     * @param publicKeyY P-256 public key Y coordinate
     * @param salt Salt for deterministic address (e.g., hash of user ID)
     * @return wallet Address of deployed wallet
     *
     * @custom:security Validates public key is on P-256 curve before deployment
     *   Prevents creating bricked wallets with invalid keys
     */
    function createWallet(
        uint256 publicKeyX,
        uint256 publicKeyY,
        bytes32 salt
    ) external returns (address wallet) {
        // Validate public key is on P-256 curve
        if (!_isValidPublicKey(publicKeyX, publicKeyY)) revert InvalidPublicKey();

        // Compute expected address
        wallet = computeAddress(publicKeyX, publicKeyY, salt);

        // Check if already deployed
        uint256 size;
        assembly {
            size := extcodesize(wallet)
        }
        if (size > 0) {
            revert WalletAlreadyExists(wallet);
        }

        // Deploy with CREATE2 for deterministic address
        wallet = address(new PasskeyWallet7212{salt: salt}(publicKeyX, publicKeyY));

        emit WalletCreated(wallet, publicKeyX, publicKeyY, msg.sender);
    }

    /**
     * @dev Validate public key is a valid P-256 curve point
     * @param x Public key X coordinate
     * @param y Public key Y coordinate
     * @return True if point is on curve, false otherwise
     *
     * Checks performed:
     * 1. x < p and y < p (within field bounds)
     * 2. (x, y) ≠ (0, 0) (not the identity element)
     * 3. y² ≡ x³ + ax + b (mod p) (satisfies curve equation)
     *
     * Why this matters:
     * - Prevents factory from deploying wallets with invalid keys
     * - Invalid keys would create bricked wallets (funds locked forever)
     * - Fail-fast: Reject at deployment, not when user tries to use wallet
     */
    function _isValidPublicKey(uint256 x, uint256 y) private pure returns (bool) {
        // Check 1 & 2: Within field bounds and not identity element
        if (x >= P256_P || y >= P256_P || (x == 0 && y == 0)) {
            return false;
        }

        // Check 3: Satisfies curve equation y² = x³ + ax + b (mod p)
        uint256 lhs = mulmod(y, y, P256_P); // y²
        uint256 rhs = mulmod(mulmod(x, x, P256_P), x, P256_P); // x³
        rhs = addmod(rhs, mulmod(P256_A, x, P256_P), P256_P); // x³ + ax
        rhs = addmod(rhs, P256_B, P256_P); // x³ + ax + b

        return lhs == rhs;
    }

    /**
     * @notice Compute wallet address before deployment
     * @param publicKeyX P-256 public key X coordinate
     * @param publicKeyY P-256 public key Y coordinate
     * @param salt Salt for deterministic address
     * @return Address where wallet will be deployed
     */
    function computeAddress(
        uint256 publicKeyX,
        uint256 publicKeyY,
        bytes32 salt
    ) public view returns (address) {
        bytes memory bytecode = abi.encodePacked(
            type(PasskeyWallet7212).creationCode,
            abi.encode(publicKeyX, publicKeyY)
        );

        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(bytecode))
        );

        return address(uint160(uint256(hash)));
    }
}

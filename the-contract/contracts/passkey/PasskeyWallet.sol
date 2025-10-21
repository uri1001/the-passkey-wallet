// SPDX-License-Identifier: MIT
pragma solidity 0.8.21;

import {WebAuthn} from "./p256/WebAuthn.sol";

/**
 * @title PasskeyWallet
 * @notice Smart wallet controlled by P-256 passkey signatures
 * @dev Uses Daimo's p256-verifier for signature verification
 */
contract PasskeyWallet {
    /*//////////////////////////////////////////////////////////////
                            CUSTOM ERRORS
    //////////////////////////////////////////////////////////////*/

    /// @notice Thrown when transaction deadline has passed
    error TransactionExpired(uint256 deadline, uint256 currentTime);

    /// @notice Thrown when public key is not a valid P-256 curve point
    /// @dev Prevents deployment with invalid keys that would brick the wallet
    error InvalidPublicKey();

    /// @notice Thrown when signature verification fails
    error InvalidSignature();

    /// @notice Thrown when external transaction execution fails
    /// @param target The address that was called
    /// @param returnData The error data returned from the failed call
    error TransactionFailed(address target, bytes returnData);

    /// @notice Thrown when attempting to send to zero address
    error ZeroAddressNotAllowed();

    /// @notice Thrown when gas limit is insufficient for execution
    /// @param required Minimum gas required
    /// @param provided Gas limit provided
    error InsufficientGasLimit(uint256 required, uint256 provided);

    /*//////////////////////////////////////////////////////////////
                            STRUCTS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice WebAuthn signature data structure
     * @dev Matches the format expected by WebAuthn.verifySignature()
     */
    struct WebAuthnAuth {
        bytes authenticatorData;
        string clientDataJSON;
        uint256 challengeLocation;
        uint256 responseTypeLocation;
        uint256 r; // signature r component
        uint256 s; // signature s component
    }

    /*//////////////////////////////////////////////////////////////
                        STATE VARIABLES
    //////////////////////////////////////////////////////////////*/

    // Public key coordinates (immutable - set once, never changes)
    uint256 public immutable publicKeyX;
    uint256 public immutable publicKeyY;

    // Nonce for replay protection (increments with each transaction)
    uint256 public nonce;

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

    /*//////////////////////////////////////////////////////////////
                            EVENTS
    //////////////////////////////////////////////////////////////*/

    /// @notice Emitted when a transaction is executed
    event TransactionExecuted(
        address indexed to,
        uint256 value,
        bytes data,
        uint256 nonce
    );

    /*//////////////////////////////////////////////////////////////
                            CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Create wallet controlled by P-256 public key
     * @param _x Public key X coordinate
     * @param _y Public key Y coordinate
     *
     * @custom:security Validates public key is on P-256 curve to prevent:
     *   - Bricked wallets (invalid keys → funds locked forever)
     *   - Invalid curve attacks (twist curve, small subgroup)
     *   - Field overflow attacks (x or y >= p)
     */
    constructor(uint256 _x, uint256 _y) {
        if (!_isValidPublicKey(_x, _y)) revert InvalidPublicKey();

        publicKeyX = _x;
        publicKeyY = _y;

        // nonce starts at 0 automatically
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
     * - Without validation, wallets can be deployed with invalid keys
     * - Invalid keys pass deployment but FAIL on every transaction
     * - Result: Funds permanently locked, no way to recover
     * - Defense-in-depth: Validate early, even though P256Verifier also validates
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
     * @notice Execute a transaction signed by the passkey
     * @dev Verifies WebAuthn signature and checks deadline before execution
     * @param to Destination address for the transaction
     * @param value ETH amount to send (in wei)
     * @param data Call data for contract interaction (use 0x for simple transfers)
     * @param gasLimit Maximum gas to forward to the target contract (0 = forward all)
     * @param deadline Unix timestamp after which transaction is invalid
     * @param webAuthnSignature WebAuthn signature from passkey (ABI-encoded WebAuthnAuth struct)
     * @return result The return data from the executed transaction
     *
     * @custom:security Requires valid P-256 signature from wallet's public key
     * @custom:security Increments nonce to prevent replay attacks
     * @custom:security Uses EIP-191 domain separation
     * @custom:security Enforces transaction deadline to prevent stale executions
     * @custom:security Limits gas forwarded to prevent griefing attacks
     */
    function execute(
        address to,
        uint256 value,
        bytes calldata data,
        uint256 gasLimit,
        uint256 deadline,
        bytes calldata webAuthnSignature
    ) external returns (bytes memory) {
        // Check 1: Validate deadline
        if (block.timestamp > deadline) {
            revert TransactionExpired(deadline, block.timestamp);
        }

        // Check 2: Prevent sending to zero address
        if (to == address(0)) {
            revert ZeroAddressNotAllowed();
        }

        // Step 1: Create message hash (EIP-191 domain separation)
        bytes32 messageHash = keccak256(
            abi.encodePacked(
                "\x19\x01", // EIP-191 prefix
                block.chainid, // prevent replay across chains
                address(this), // prevent replay across wallets
                to, // transaction destination
                value, // ETH amount
                data, // call data
                gasLimit, // maximum gas for call
                deadline, // transaction expiry
                nonce // prevent replay of same transaction
            )
        );

        // Step 2: Verify WebAuthn signature
        WebAuthnAuth memory auth = abi.decode(webAuthnSignature, (WebAuthnAuth));

        if (
            !WebAuthn.verifySignature({
                challenge: abi.encode(messageHash),
                authenticatorData: auth.authenticatorData,
                requireUserVerification: false,
                clientDataJSON: auth.clientDataJSON,
                challengeLocation: auth.challengeLocation,
                responseTypeLocation: auth.responseTypeLocation,
                r: auth.r,
                s: auth.s,
                x: publicKeyX,
                y: publicKeyY
            })
        ) {
            revert InvalidSignature();
        }

        // Step 3: Increment nonce to prevent replay
        nonce++;

        // Step 4: Execute transaction with gas limit
        (bool success, bytes memory result) = to.call{
            value: value,
            gas: gasLimit == 0 ? gasleft() : gasLimit // 0 = forward all gas
        }(data);
        if (!success) {
            revert TransactionFailed(to, result);
        }

        // Emit event (nonce - 1 because we already incremented)
        emit TransactionExecuted(to, value, data, nonce - 1);

        return result;
    }

    /// @notice Allow wallet to receive ETH
    receive() external payable {}
}

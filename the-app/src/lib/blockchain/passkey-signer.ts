'use client'

// passkey signing utilities for WebAuthn P-256 signatures
// REAL implementation - production crypto

import { WEBAUTHN_CONFIG } from '@/config/blockchain'
import type { PublicKeyCoordinates } from '@/types/passkey'
import { decodeCredentialPublicKey } from '@simplewebauthn/server/helpers'
import { concat, keccak256, numberToBytes, toBytes, type Hex } from 'viem'
import type { WebAuthnAssertion } from './webauthn-formatter'

/**
 * CRITICAL: RP_ID VALIDATION
 *
 * The RP_ID used during passkey signing MUST match the RP_ID used during passkey creation.
 *
 * Development Flow:
 * - Creation: better-auth server (prysm-server-account) uses PASSKEY_RP_ID=localhost
 * - Signing: this code uses WEBAUTHN_CONFIG.RP_ID='localhost'
 * - Result: authenticatorData contains SHA-256('localhost') ✅
 *
 * Production Flow:
 * - Creation: better-auth server uses PASSKEY_RP_ID=app.prysm-labs.com
 * - Signing: this code uses WEBAUTHN_CONFIG.RP_ID='app.prysm-labs.com'
 * - Result: authenticatorData contains SHA-256('app.prysm-labs.com') ✅
 *
 * Mismatch Scenario (BUG):
 * - Creation: better-auth uses 'localhost'
 * - Signing: no rpId specified → browser uses current origin
 * - Result: authenticatorData contains SHA-256('localhost:9001') ❌
 * - Contract validation: FAILS because hashes don't match!
 *
 * Reference: demo-passkey.ts lines 99-100, 409-414
 */

/**
 * passkey signer for WebAuthn operations
 */
export class PasskeySigner {
	/**
	 * extract P-256 public key coordinates from COSE format (REAL CRYPTO)
	 *
	 * @param cosePublicKey - Base64-encoded COSE public key from WebAuthn credential
	 * @returns Public key coordinates {x, y} as 0x-prefixed hex strings
	 * @throws Error if public key format is invalid
	 */
	static extractPublicKey(cosePublicKey: string): PublicKeyCoordinates {
		try {
			// decode COSE public key from Base64
			const decoded = decodeCredentialPublicKey(Buffer.from(cosePublicKey, 'base64'))

			// COSE key parameters for P-256 (ES256):
			// -2 = x coordinate (32 bytes)
			// -3 = y coordinate (32 bytes)
			const x = decoded.get(-2 as number)
			const y = decoded.get(-3 as number)

			if (!x || !y) {
				throw new Error('Invalid COSE public key structure: missing x or y coordinate')
			}

			// convert to 0x-prefixed hex strings (64 chars each)
			return {
				x: '0x' + Buffer.from(x as unknown as Uint8Array).toString('hex'),
				y: '0x' + Buffer.from(y as unknown as Uint8Array).toString('hex'),
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Unknown error'
			throw new Error(`Failed to extract public key: ${message}`)
		}
	}

	/**
	 * create EIP-191 transaction hash for signing (REAL HASHING)
	 * matches PasskeyWallet7212.execute() hash format exactly
	 *
	 * CRITICAL: This must match the contract's message hash format EXACTLY
	 * Contract hash (PasskeyWallet7212.sol line 189-201):
	 * keccak256(abi.encodePacked(
	 *   "\x19\x01",
	 *   block.chainid,
	 *   address(this),
	 *   to,
	 *   value,
	 *   data,
	 *   gasLimit,
	 *   deadline,
	 *   nonce
	 * ))
	 *
	 * @param walletAddress - wallet contract address
	 * @param to - transaction recipient
	 * @param value - ETH amount (in wei)
	 * @param data - transaction data
	 * @param gasLimit - maximum gas for execution (0 = forward all)
	 * @param deadline - Unix timestamp after which transaction is invalid
	 * @param nonce - wallet nonce
	 * @param chainId - network chain ID
	 * @returns keccak256 hash of packed data
	 */
	static createTransactionHash(
		walletAddress: `0x${string}`,
		to: `0x${string}`,
		value: bigint,
		data: `0x${string}`,
		gasLimit: bigint,
		deadline: number,
		nonce: bigint,
		chainId: number,
	): `0x${string}` {
		// EIP-191 format matching PasskeyWallet7212.sol (lines 189-201)
		// CRITICAL: This MUST match demo-passkey.ts lines 263-273 EXACTLY
		// Uses viem's numberToBytes and toBytes to create proper Uint8Array encoding
		// Reference: /idx-contracts-studio/tests/passkey/utils/webauthn.ts
		const packed = concat([
			toBytes('0x1901'), // bytes2 - EIP-191 prefix
			numberToBytes(BigInt(chainId), { size: 32 }), // uint256 - chain ID
			toBytes(walletAddress.toLowerCase() as Hex), // address - wallet (normalized)
			toBytes(to.toLowerCase() as Hex), // address - recipient (normalized)
			numberToBytes(value, { size: 32 }), // uint256 - ETH amount
			data === '0x' ? new Uint8Array(0) : toBytes(data), // bytes - call data (proper empty)
			numberToBytes(gasLimit, { size: 32 }), // uint256 - gas limit
			numberToBytes(BigInt(deadline), { size: 32 }), // uint256 - deadline
			numberToBytes(nonce, { size: 32 }), // uint256 - nonce
		])

		return keccak256(packed)
	}
}

/**
 * sign transaction with WebAuthn passkey (REAL SIGNING)
 *
 * @param credentialId - passkey credential ID from better-auth
 * @param challenge - message hash to sign
 * @returns WebAuthn assertion with signature
 */
export const signWithPasskey = async (
	credentialId: string,
	challenge: `0x${string}`,
): Promise<WebAuthnAssertion> => {
	try {
		// convert challenge to ArrayBuffer
		const challengeBuffer = hexToBuffer(challenge)

		// request WebAuthn assertion (biometric authentication!)
		// CRITICAL: rpId MUST be specified and match the RP_ID used during passkey creation
		const credential = (await navigator.credentials.get({
			publicKey: {
				challenge: challengeBuffer,
				rpId: WEBAUTHN_CONFIG.RP_ID, // CRITICAL: Must match better-auth server config!
				allowCredentials: [
					{
						id: base64urlToBuffer(credentialId),
						type: 'public-key',
					},
				],
				userVerification: 'preferred',
			},
		})) as PublicKeyCredential | null

		if (!credential) {
			throw new Error('User cancelled passkey authentication')
		}

		const response = credential.response as AuthenticatorAssertionResponse

		return {
			authenticatorData: response.authenticatorData,
			clientDataJSON: response.clientDataJSON,
			signature: response.signature,
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Signing failed'
		throw new Error(`signWithPasskey failed: ${message}`)
	}
}

/**
 * convert base64url to ArrayBuffer
 */
const base64urlToBuffer = (base64url: string): ArrayBuffer => {
	// convert base64url to base64
	const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')

	// decode base64
	const binary = atob(base64)
	const bytes = new Uint8Array(binary.length)

	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i)
	}

	return bytes.buffer
}

/**
 * convert hex to ArrayBuffer
 */
const hexToBuffer = (hex: string): ArrayBuffer => {
	const clean = hex.startsWith('0x') ? hex.slice(2) : hex
	const bytes = new Uint8Array(clean.length / 2)

	for (let i = 0; i < bytes.length; i++) {
		bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
	}

	return bytes.buffer
}

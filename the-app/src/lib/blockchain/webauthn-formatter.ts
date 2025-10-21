// format WebAuthn assertion response into contract-compatible struct

import type { WebAuthnAuth } from '@/types/contracts'
import { toHex } from 'viem'
import { parseASN1Signature } from './asn1-parser'

/**
 * WebAuthn assertion response from navigator.credentials.get()
 */
export interface WebAuthnAssertion {
	authenticatorData: ArrayBuffer
	clientDataJSON: ArrayBuffer
	signature: ArrayBuffer
}

/**
 * format WebAuthn assertion into contract struct
 *
 * @param assertion - WebAuthn assertion from passkey signing
 * @param challenge - message hash that was signed (for verification)
 * @returns formatted WebAuthnAuth struct for contract call
 */
export const formatWebAuthnAuth = (
	assertion: WebAuthnAssertion,
	challenge: `0x${string}`,
): WebAuthnAuth => {
	try {
		// step 1: parse signature into r, s components
		const { r, s } = parseASN1Signature(assertion.signature)

		// step 2: convert authenticatorData to hex
		const authenticatorData = toHex(new Uint8Array(assertion.authenticatorData))

		// step 3: decode clientDataJSON (UTF-8 string)
		const clientDataJSON = new TextDecoder().decode(assertion.clientDataJSON)

		// step 4: find challenge location in clientDataJSON
		// CRITICAL: Contract expects byte offset of "challenge" KEY, not the value!
		// See demo-passkey.ts line 186 and WebAuthn7212.sol line 166
		const challengeLocation = BigInt(findByteOffset(clientDataJSON, '"challenge"'))

		// step 5: find response type location
		// CRITICAL: Contract expects byte offset of "type" KEY, not the value!
		// See demo-passkey.ts line 188 and WebAuthn7212.sol line 154
		const responseTypeLocation = BigInt(findByteOffset(clientDataJSON, '"type"'))

		return {
			authenticatorData,
			clientDataJSON,
			challengeLocation,
			responseTypeLocation,
			r,
			s,
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error'
		throw new Error(`Failed to format WebAuthnAuth: ${message}`)
	}
}

/**
 * find byte offset of a substring in a string
 * CRITICAL: Returns byte offset, not character offset (UTF-8 safe)
 *
 * This matches the demo implementation (demo-passkey.ts lines 167-173)
 * Contract validation requires BYTE offsets, not character positions!
 *
 * @param str - String to search in
 * @param substr - Substring to find
 * @returns Byte offset of substring start
 */
const findByteOffset = (str: string, substr: string): number => {
	const index = str.indexOf(substr)

	if (index === -1) {
		throw new Error(`Substring "${substr}" not found in clientDataJSON`)
	}

	// convert character index to byte offset (UTF-8 encoding)
	// This handles multi-byte characters correctly
	return Buffer.from(str.substring(0, index)).length
}

// ASN.1 DER signature parser for WebAuthn P-256 signatures

/**
 * P-256 curve order (n) and half order (n/2) for malleability check
 * These constants ensure signatures are non-malleable (s <= n/2)
 *
 * Reference: FIPS 186-4, SEC 2 (secp256r1/P-256)
 * Source: demo-passkey.ts lines 142-143
 */
const P256_N = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551')
const P256_N_DIV_2 = P256_N / BigInt(2)

/**
 * parse ASN.1 DER encoded signature into r, s components
 *
 * WebAuthn returns P-256 signatures in ASN.1 DER format:
 * SEQUENCE (0x30) { r: INTEGER (0x02), s: INTEGER (0x02) }
 *
 * P-256 signatures are 64 bytes total (r: 32 bytes, s: 32 bytes)
 * but DER encoding adds length prefixes and may pad with zeros
 *
 * IMPORTANT: This function also normalizes s to prevent signature malleability
 * If s > n/2, it flips s to make it non-malleable: s' = n - s
 *
 * @param derSignature - ArrayBuffer from WebAuthn assertion.response.signature
 * @returns signature components {r, s} as bigint (with s normalized)
 */
export const parseASN1Signature = (derSignature: ArrayBuffer): { r: bigint; s: bigint } => {
	const der = new Uint8Array(derSignature)
	let offset = 0

	// helper: read next byte
	const readByte = (): number => {
		if (offset >= der.length) {
			throw new Error('Unexpected end of DER signature')
		}
		return der[offset++]
	}

	// helper: read length (DER encoding)
	const readLength = (): number => {
		const firstByte = readByte()

		// short form: length < 128
		if (firstByte < 0x80) {
			return firstByte
		}

		// long form: next N bytes contain length
		const numLengthBytes = firstByte & 0x7f
		let length = 0

		for (let i = 0; i < numLengthBytes; i++) {
			length = (length << 8) | readByte()
		}

		return length
	}

	// helper: read integer value
	const readInteger = (): bigint => {
		const tag = readByte()
		if (tag !== 0x02) {
			throw new Error(`Expected INTEGER tag (0x02), got 0x${tag.toString(16)}`)
		}

		let length = readLength()
		const value = new Uint8Array(length)

		for (let i = 0; i < length; i++) {
			value[i] = readByte()
		}

		// remove leading zero padding (DER uses this for positive numbers)
		let startIndex = 0
		if (value[0] === 0x00 && value.length > 1) {
			startIndex = 1
			length--
		}

		// convert bytes to bigint
		let result = BigInt(0)
		for (let i = startIndex; i < value.length; i++) {
			result = (result << BigInt(8)) | BigInt(value[i])
		}

		return result
	}

	try {
		// parse SEQUENCE tag
		const sequenceTag = readByte()
		if (sequenceTag !== 0x30) {
			throw new Error(`Expected SEQUENCE tag (0x30), got 0x${sequenceTag.toString(16)}`)
		}

		// read sequence length (unused, we read r and s directly)
		readLength()

		// read r value
		const r = readInteger()

		// read s value
		let s = readInteger()

		// validate: r and s must be positive
		if (r <= BigInt(0) || s <= BigInt(0)) {
			throw new Error('Invalid signature: r or s is zero or negative')
		}

		// CRITICAL: Normalize s to prevent signature malleability
		// Contract (P2567212.sol line 54) rejects s > n/2
		// If s > n/2, flip it: s' = n - s
		// This ensures only one valid signature exists for each (r, s) pair
		// Reference: demo-passkey.ts lines 145-148
		if (s > P256_N_DIV_2) {
			s = P256_N - s
		}

		return { r, s }
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error'
		throw new Error(`Failed to parse ASN.1 signature: ${message}`)
	}
}

/**
 * format signature component as 0x-prefixed hex string (32 bytes padded)
 */
export const formatSignatureComponent = (value: bigint): `0x${string}` => {
	// convert to hex without 0x prefix
	let hex = value.toString(16)

	// pad to 64 characters (32 bytes)
	hex = hex.padStart(64, '0')

	return `0x${hex}`
}

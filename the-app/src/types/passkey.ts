// passkey-related types for WebAuthn and P-256 public keys

/**
 * passkey credential stored by better-auth
 */
export interface PasskeyCredential {
	id: string
	name: string
	credentialID: string
	publicKey: string // Base64-encoded COSE public key
	createdAt: number
}

/**
 * P-256 public key coordinates extracted from COSE format
 */
export interface PublicKeyCoordinates {
	x: string // 0x-prefixed hex (64 chars)
	y: string // 0x-prefixed hex (64 chars)
}

/**
 * passkey information with extracted public key coordinates
 */
export interface PasskeyInfo extends PasskeyCredential {
	coordinates?: PublicKeyCoordinates
}

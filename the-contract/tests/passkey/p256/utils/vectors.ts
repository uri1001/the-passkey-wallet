/**
 * Hardcoded WebAuthn Test Vectors
 *
 * These are proven, audited test vectors from lib/p256-verifier/test/WebAuthn.t.sol
 * that are GUARANTEED to work with WebAuthn.sol and P256Verifier.sol contracts.
 *
 * Using hardcoded vectors follows the KISS principle:
 * - Simple: No complex generation logic
 * - Reliable: Proven to work in production
 * - Fast: No crypto computation overhead
 * - Audited: Included in Veridise audit scope
 *
 * Source: lib/p256-verifier/test/WebAuthn.t.sol
 * Audit: lib/p256-verifier/audits/2023-11-veridise-webauthn.pdf
 */

import { encodeAbiParameters, type Hex } from 'viem'

/**
 * P-256 Keypair structure
 */
export interface P256KeypairVector {
    publicKeyX: bigint
    publicKeyY: bigint
    // Note: Private key intentionally NOT included (test vectors are for verification only)
}

/**
 * WebAuthn Assertion structure (matches WebAuthnAuth struct in PasskeyWallet.sol)
 */
export interface WebAuthnAssertionVector {
    challenge: Hex
    authenticatorData: Hex
    clientDataJSON: string
    challengeLocation: number
    responseTypeLocation: number
    r: bigint
    s: bigint
}

/**
 * Complete WebAuthn test vector
 */
export interface WebAuthnTestVector {
    keypair: P256KeypairVector
    assertion: WebAuthnAssertionVector
    rpId: string
    requireUserVerification: boolean
}

/**
 * Primary test vector from lib/p256-verifier/test/WebAuthn.t.sol
 *
 * This is the main test vector used in the audited p256-verifier repository.
 * It represents a valid WebAuthn "webauthn.get" assertion for the challenge "test".
 *
 * Characteristics:
 * - Challenge: hex"74657374" ("test" in ASCII)
 * - RP ID: "funny-froyo-3f9b75.netlify.app"
 * - Flags: 0x1d (UP + UV + BE + BS all set)
 * - Signature: Non-malleable (s <= n/2)
 */
export const WEBAUTHN_VECTOR_1: WebAuthnTestVector = {
    keypair: {
        publicKeyX: 0x80d9326e49eb6314d03f58830369ea5bafbc4e2709b30bff1f4379586ca869d9n,
        publicKeyY: 0x806ed746d8ac6c2779a472d8c1ed4c200b07978d9d8d8d862be8b7d4b7fb6350n,
    },
    assertion: {
        challenge: '0x74657374', // "test" in ASCII hex
        authenticatorData:
            '0xe0b592a7dd54eedeec65206e031fc196b8e5915f9b389735860c83854f65dc0e1d00000000',
        clientDataJSON:
            '{"type":"webauthn.get","challenge":"dGVzdA","origin":"https://funny-froyo-3f9b75.netlify.app"}',
        challengeLocation: 23,
        responseTypeLocation: 1,
        r: 0x32e005a53ae49a96ac88c715243638dd5c985fbd463c727d8eefd05bee4e2570n,
        s: 0x7a4fef4d0b11187f95f69eefbb428df8ac799bbd9305066b1e9c9fe9a5bcf8c4n,
    },
    rpId: 'funny-froyo-3f9b75.netlify.app',
    requireUserVerification: false,
}

/**
 * Helper to encode WebAuthn assertion for contract calls
 *
 * @param assertion - WebAuthn assertion vector
 * @returns ABI-encoded WebAuthnAuth struct
 */
export const encodeWebAuthnVector = (assertion: WebAuthnAssertionVector): Hex => {
    return encodeAbiParameters(
        [
            {
                type: 'tuple',
                components: [
                    { name: 'authenticatorData', type: 'bytes' },
                    { name: 'clientDataJSON', type: 'string' },
                    { name: 'challengeLocation', type: 'uint256' },
                    { name: 'responseTypeLocation', type: 'uint256' },
                    { name: 'r', type: 'uint256' },
                    { name: 's', type: 'uint256' },
                ],
            },
        ],
        [
            {
                authenticatorData: assertion.authenticatorData,
                clientDataJSON: assertion.clientDataJSON,
                challengeLocation: BigInt(assertion.challengeLocation),
                responseTypeLocation: BigInt(assertion.responseTypeLocation),
                r: assertion.r,
                s: assertion.s,
            },
        ],
    )
}

/**
 * Default export: Primary known-good vector
 */
export default WEBAUTHN_VECTOR_1

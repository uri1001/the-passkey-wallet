/**
 * P256 Testing Utilities
 *
 * Helper functions for P256 (secp256r1) signature generation, verification,
 * and test vector management.
 *
 * Used across P256.test.ts, P256Verifier.test.ts, and other P256-related tests.
 */

import { p256 } from '@noble/curves/nist.js'
import { webcrypto } from 'crypto'
import fs from 'fs'
import path from 'path'

/**
 * P256 curve order (n) - number of points on the curve
 */
export const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n

/**
 * P256 curve order divided by 2 (n/2) - used for malleability check
 */
export const P256_N_DIV_2 =
    57896044605178124381348723474703786764998477612067880171211129530534256022184n

/**
 * P256 prime field modulus (p)
 */
export const P256_P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn

/**
 * Wycheproof test vector structure
 */
export interface WycheproofVector {
    x: string
    y: string
    r: string
    s: string
    hash: string
    valid: boolean
    msg: string
    comment: string
}

/**
 * Scure Base64URL test vector structure
 */
export interface ScureBase64URLVector {
    data: string
    base64url: string
}

/**
 * P256 signature result
 */
export interface P256Signature {
    r: bigint
    s: bigint
    messageHash: Uint8Array
    publicKey: {
        x: bigint
        y: bigint
    }
}

/**
 * Generate a random P256 signature using SubtleCrypto
 *
 * @param message - Message to sign (hex string or Uint8Array)
 * @returns P256Signature with r, s, messageHash, and public key coordinates
 */
export const generateRandomP256Signature = async (
    message?: string | Uint8Array,
): Promise<P256Signature> => {
    const p256Alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }

    // Generate keypair
    const keyPair = await webcrypto.subtle.generateKey(p256Alg as any, true, ['sign', 'verify'])

    // Export public key to get coordinates
    const publicKeyDer = await webcrypto.subtle.exportKey('spki', keyPair.publicKey)
    const publicKeyBytes = Buffer.from(publicKeyDer as ArrayBuffer)
    const uncompressed = publicKeyBytes.subarray(publicKeyBytes.length - 64)

    const x = BigInt('0x' + uncompressed.subarray(0, 32).toString('hex'))
    const y = BigInt('0x' + uncompressed.subarray(32, 64).toString('hex'))

    // Prepare message
    const msgBytes =
        typeof message === 'string'
            ? Buffer.from(message.replace('0x', ''), 'hex')
            : Buffer.from(message || 'deadbeef', 'hex')

    // Hash message
    const messageHash = new Uint8Array(await webcrypto.subtle.digest('SHA-256', msgBytes))

    // Sign
    const signatureBytes = await webcrypto.subtle.sign(p256Alg as any, keyPair.privateKey, msgBytes)
    const sig = Buffer.from(signatureBytes)

    const r = BigInt('0x' + sig.subarray(0, 32).toString('hex'))
    const s = BigInt('0x' + sig.subarray(32, 64).toString('hex'))

    return {
        r,
        s,
        messageHash,
        publicKey: { x, y },
    }
}

/**
 * Verify a P256 signature using SubtleCrypto
 *
 * @param params.message - Original message (hex string or Uint8Array)
 * @param params.signature - Signature (r || s as Uint8Array or {r, s})
 * @param params.publicKey - Public key coordinates {x, y}
 * @returns true if signature is valid
 */
export const verifyWithSubtle = async ({
    message,
    signature,
    publicKey,
}: {
    message: string | Uint8Array
    signature: Uint8Array | { r: bigint; s: bigint }
    publicKey: { x: bigint; y: bigint }
}): Promise<boolean> => {
    const p256Alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }

    // Convert public key coordinates to base64url for JWK format
    const xBytes = Buffer.from(publicKey.x.toString(16).padStart(64, '0'), 'hex')
    const yBytes = Buffer.from(publicKey.y.toString(16).padStart(64, '0'), 'hex')

    const jwk = {
        kty: 'EC',
        crv: 'P-256',
        x: xBytes.toString('base64url'),
        y: yBytes.toString('base64url'),
    }

    // Import public key
    const pubKey = await webcrypto.subtle.importKey('jwk', jwk, p256Alg, false, ['verify'])

    // Prepare signature bytes
    let sigBytes: Uint8Array
    if ('r' in signature && 's' in signature) {
        const rBytes = Buffer.from(signature.r.toString(16).padStart(64, '0'), 'hex')
        const sBytes = Buffer.from(signature.s.toString(16).padStart(64, '0'), 'hex')
        sigBytes = new Uint8Array([...rBytes, ...sBytes])
    } else {
        sigBytes = signature
    }

    // Prepare message
    const msgBytes =
        typeof message === 'string'
            ? Buffer.from(message.replace('0x', ''), 'hex')
            : Buffer.from(message)

    // Verify
    return await webcrypto.subtle.verify(p256Alg as any, pubKey, sigBytes, msgBytes)
}

/**
 * Verify a P256 signature using @noble/curves
 *
 * Note: @noble/curves v2 rejects malleable signatures (s > n/2) by default.
 * To allow malleable signatures, use { lowS: false } option.
 *
 * @param params.messageHash - Message hash (32 bytes)
 * @param params.signature - Signature (r || s as Uint8Array or {r, s})
 * @param params.publicKey - Public key coordinates {x, y}
 * @param params.lowS - Reject malleable signatures (default: true)
 * @returns true if signature is valid
 */
export const verifyWithNoble = ({
    messageHash,
    signature,
    publicKey,
    lowS = true,
}: {
    messageHash: Uint8Array | string
    signature: Uint8Array | { r: bigint; s: bigint }
    publicKey: { x: bigint; y: bigint }
    lowS?: boolean
}): boolean => {
    // Prepare public key (uncompressed format: 0x04 || x || y)
    const xBytes = Buffer.from(publicKey.x.toString(16).padStart(64, '0'), 'hex')
    const yBytes = Buffer.from(publicKey.y.toString(16).padStart(64, '0'), 'hex')
    const pubKeyBytes = new Uint8Array([0x04, ...xBytes, ...yBytes])

    // Prepare signature
    let sigBytes: Uint8Array
    if ('r' in signature && 's' in signature) {
        const rBytes = Buffer.from(signature.r.toString(16).padStart(64, '0'), 'hex')
        const sBytes = Buffer.from(signature.s.toString(16).padStart(64, '0'), 'hex')
        sigBytes = new Uint8Array([...rBytes, ...sBytes])
    } else {
        sigBytes = signature
    }

    // Prepare message hash
    const hashBytes =
        typeof messageHash === 'string'
            ? Buffer.from(messageHash.replace('0x', ''), 'hex')
            : Buffer.from(messageHash)

    // Verify using @noble/curves
    // lowS option: if false, allows malleable signatures (s > n/2)
    try {
        return p256.verify(sigBytes, hashBytes, pubKeyBytes, { lowS })
    } catch {
        // If verification throws (invalid signature format), return false
        return false
    }
}

/**
 * Check if a signature is malleable (s > n/2)
 *
 * Malleable signatures can be transformed into another valid signature
 * for the same message, which is a security concern.
 *
 * @param s - Signature component s
 * @returns true if signature is malleable
 */
export const isSignatureMalleable = (s: bigint): boolean => {
    return s > P256_N_DIV_2
}

/**
 * Load Wycheproof test vectors from JSONL file
 *
 * @param limit - Maximum number of vectors to load (default: all)
 * @returns Array of Wycheproof test vectors
 */
export const loadWycheproofVectors = (limit?: number): WycheproofVector[] => {
    const vectorPath = path.join(
        process.cwd(),
        'contracts/passkey/p256/test-vectors/vectors_wycheproof.jsonl',
    )
    const content = fs.readFileSync(vectorPath, 'utf-8')
    const lines = content.trim().split('\n')

    const vectors = lines.map(line => JSON.parse(line) as WycheproofVector)

    return limit ? vectors.slice(0, limit) : vectors
}

/**
 * Load Scure Base64URL test vectors from JSONL file
 *
 * @param limit - Maximum number of vectors to load (default: all)
 * @returns Array of Scure Base64URL test vectors
 */
export const loadScureBase64URLVectors = (limit?: number): ScureBase64URLVector[] => {
    const vectorPath = path.join(
        process.cwd(),
        'contracts/passkey/p256/test-vectors/vectors_scure_base64url.jsonl',
    )
    const content = fs.readFileSync(vectorPath, 'utf-8')
    const lines = content.trim().split('\n')

    const vectors = lines.map(line => JSON.parse(line) as ScureBase64URLVector)

    return limit ? vectors.slice(0, limit) : vectors
}

/**
 * Generate N random P256 signatures for benchmarking
 *
 * @param count - Number of signatures to generate
 * @returns Array of P256Signature objects
 */
export const generateRandomSignatures = async (count: number): Promise<P256Signature[]> => {
    const signatures: P256Signature[] = []

    for (let i = 0; i < count; i++) {
        const message = `deadbeef${i.toString(16).padStart(8, '0')}`
        const sig = await generateRandomP256Signature(message)
        signatures.push(sig)
    }

    return signatures
}

/**
 * Convert bigint to padded hex string (64 characters)
 *
 * @param value - BigInt value
 * @returns Hex string padded to 64 characters
 */
export const toHex64 = (value: bigint): string => {
    return value.toString(16).padStart(64, '0')
}

/**
 * Convert hex string to bigint
 *
 * @param hex - Hex string (with or without 0x prefix)
 * @returns BigInt value
 */
export const hexToBigInt = (hex: string): bigint => {
    return BigInt('0x' + hex.replace('0x', ''))
}

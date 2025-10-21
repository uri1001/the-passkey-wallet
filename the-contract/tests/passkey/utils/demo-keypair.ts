/**
 * Hardcoded P-256 Keypair for Demo Script
 *
 * This is a FIXED keypair used when --use-hardcoded-keypair flag is set in demo script.
 * It enables fund recovery since we know the private key.
 *
 * ⚠️  TESTNET ONLY - This private key is publicly known!
 * ⚠️  NEVER use this for mainnet or real funds!
 *
 * Generated: 2025-10-26
 * Purpose: Enable testnet fund recovery for demo runs
 */

import { p256 } from '@noble/curves/nist.js'
import { webcrypto } from 'crypto'

import type { P256Keypair } from './webauthn.js'

/**
 * Demo P-256 private key (32 bytes, hex)
 *
 * This is a KNOWN private key for testnet demos only.
 * Anyone who has access to this code can control wallets created with this key.
 *
 * ⚠️  PUBLICLY KNOWN - TESTNET ONLY!
 */
const DEMO_PRIVATE_KEY_HEX = 'deadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe'

/**
 * Load the hardcoded demo keypair
 *
 * This keypair is deterministic and publicly known.
 * Use ONLY for testnet demos where fund recovery is needed.
 *
 * @returns P256Keypair with consistent public/private keys
 */
export const loadDemoKeypair = async (): Promise<P256Keypair> => {
    const p256Alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }

    // Get public key coordinates from private key using @noble/curves
    const privateKeyBytes = Buffer.from(DEMO_PRIVATE_KEY_HEX, 'hex')
    const publicKeyPoint = p256.getPublicKey(privateKeyBytes, false) // uncompressed

    // Extract x and y coordinates (skip first byte 0x04)
    const xBytes = publicKeyPoint.slice(1, 33)
    const yBytes = publicKeyPoint.slice(33, 65)

    const publicKeyX = BigInt('0x' + Buffer.from(xBytes).toString('hex'))
    const publicKeyY = BigInt('0x' + Buffer.from(yBytes).toString('hex'))

    // Import private key to SubtleCrypto (needed for signing)
    // Convert to JWK format for import
    const jwk = {
        kty: 'EC',
        crv: 'P-256',
        x: Buffer.from(xBytes).toString('base64url'),
        y: Buffer.from(yBytes).toString('base64url'),
        d: Buffer.from(privateKeyBytes).toString('base64url'),
    }

    const privateKey = await webcrypto.subtle.importKey('jwk', jwk, p256Alg, true, ['sign'])

    // Create public key object (no private key material)
    const publicKeyJwk = {
        kty: 'EC',
        crv: 'P-256',
        x: Buffer.from(xBytes).toString('base64url'),
        y: Buffer.from(yBytes).toString('base64url'),
    }

    const publicKey = await webcrypto.subtle.importKey('jwk', publicKeyJwk, p256Alg, true, [
        'verify',
    ])

    return {
        privateKey,
        publicKey,
        publicKeyBytes: new Uint8Array([0x04, ...xBytes, ...yBytes]),
        publicKeyX,
        publicKeyY,
    }
}

/**
 * Demo keypair details for documentation
 */
export const DEMO_KEYPAIR_INFO = {
    privateKey: DEMO_PRIVATE_KEY_HEX,
    note: '⚠️  PUBLICLY KNOWN - Use only for testnet demos!',
}

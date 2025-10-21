/**
 * WebAuthn Testing Utilities for Passkey Wallet
 *
 * This utility provides functions to generate valid WebAuthn signatures
 * for testing PasskeyWallet contracts in Hardhat without a real browser authenticator.
 *
 * Based on WebAuthn specification and P-256 (secp256r1) ECDSA signatures.
 *
 * @see {@link https://www.w3.org/TR/webauthn-2/|WebAuthn Specification}
 */

import { sha256 } from '@noble/hashes/sha2.js'
import { base64 } from '@scure/base'
import { webcrypto } from 'crypto'
import { concat, encodeAbiParameters, keccak256, numberToBytes, toBytes, type Hex } from 'viem'

/**
 * Convert Uint8Array to Buffer for compatibility
 */
const toBuffer = (u: Uint8Array): Buffer => Buffer.from(u)

/**
 * Encode uint32 as big-endian 4-byte buffer
 */
const encodeUint32BE = (n: number): Buffer => {
    const buf = Buffer.alloc(4)
    buf.writeUInt32BE(n, 0)
    return buf
}

/**
 * Base64URL encode (RFC 4648)
 */
const base64urlEncode = (data: Buffer | Uint8Array): string => {
    return base64.encode(data).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

/**
 * P-256 keypair for WebAuthn credential (using SubtleCrypto)
 */
export type P256Keypair = {
    privateKey: CryptoKey
    publicKey: CryptoKey
    publicKeyBytes: Uint8Array // Uncompressed: 0x04 || X (32 bytes) || Y (32 bytes)
    publicKeyX: bigint
    publicKeyY: bigint
}

/**
 * WebAuthn assertion response
 */
export type WebAuthnAssertion = {
    authenticatorData: Buffer
    clientDataJSON: string
    signature: Buffer
    challenge: Buffer
    r: bigint
    s: bigint
}

/**
 * Generate a P-256 keypair for WebAuthn credential using SubtleCrypto
 *
 * @returns P256Keypair with CryptoKey objects and coordinates
 */
export const generateP256Keypair = async (): Promise<P256Keypair> => {
    const p256Alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
    const keyPair = await webcrypto.subtle.generateKey(p256Alg as any, true, ['sign', 'verify'])

    // Export public key to get coordinates
    const publicKeyDer = await webcrypto.subtle.exportKey('spki', keyPair.publicKey)
    const publicKeyHex = Buffer.from(publicKeyDer as ArrayBuffer).toString('hex')

    // Extract uncompressed public key (last 64 bytes of SPKI format)
    const publicKeyBytes = Buffer.from(publicKeyHex.substring(54), 'hex')

    const x = publicKeyBytes.subarray(0, 32)
    const y = publicKeyBytes.subarray(32, 64)

    return {
        privateKey: keyPair.privateKey,
        publicKey: keyPair.publicKey,
        publicKeyBytes,
        publicKeyX: BigInt('0x' + x.toString('hex')),
        publicKeyY: BigInt('0x' + y.toString('hex')),
    }
}

/**
 * Create a WebAuthn assertion (signature) for a transaction using SubtleCrypto
 *
 * @param params.rpId - Relying Party ID (e.g., "localhost" or "example.com")
 * @param params.challenge - Challenge bytes to sign (typically message hash)
 * @param params.privateKey - P-256 CryptoKey for signing
 * @param params.signCount - Signature counter (default: 1)
 * @returns WebAuthn assertion with authenticatorData, clientDataJSON, and signature
 */
export const createWebAuthnAssertion = async ({
    rpId,
    challenge,
    privateKey,
    signCount = 1,
}: {
    rpId: string
    challenge: Buffer | Uint8Array
    privateKey: CryptoKey
    signCount?: number
}): Promise<WebAuthnAssertion> => {
    // 1. Build authenticatorData
    // Structure: rpIdHash (32) || flags (1) || signCount (4)
    const rpIdHash = toBuffer(sha256(Buffer.from(rpId)))
    // Flags: UP (0x01) + UV (0x04) + BE (0x08) + BS (0x10) = 0x1d
    // Always set all flags for test compatibility (matches production authenticators)
    const flags = Buffer.from([0x1d])
    const signCountBytes = encodeUint32BE(signCount)
    const authenticatorData = Buffer.concat([rpIdHash, flags, signCountBytes])

    // 2. Build clientDataJSON
    // Must be valid JSON with specific structure (NO crossOrigin field for compatibility)
    const challengeBase64url = base64urlEncode(toBuffer(challenge))
    const clientDataJSON = JSON.stringify({
        type: 'webauthn.get',
        challenge: challengeBase64url,
        origin: `https://${rpId}`,
    })

    // 3. Create data to sign: authenticatorData || SHA-256(clientDataJSON)
    const clientDataHash = toBuffer(sha256(Buffer.from(clientDataJSON)))
    const signedData = Buffer.concat([authenticatorData, clientDataHash])

    // 4. Sign with SubtleCrypto (will SHA-256 hash the data and then sign)
    const p256Alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
    const signatureArrayBuffer = await webcrypto.subtle.sign(p256Alg as any, privateKey, signedData)
    const signatureBytes = Buffer.from(signatureArrayBuffer)

    // 5. Extract r and s from signature (first 32 bytes = r, second 32 bytes = s)
    const r = BigInt('0x' + signatureBytes.subarray(0, 32).toString('hex'))
    let s = BigInt('0x' + signatureBytes.subarray(32, 64).toString('hex'))

    // 6. Normalize signature to prevent malleability (s must be <= n/2)
    // P256 curve order
    const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n
    const P256_N_DIV_2 = P256_N / 2n

    if (s > P256_N_DIV_2) {
        // Flip s to make it non-malleable: s' = n - s
        s = P256_N - s
    }

    return {
        authenticatorData,
        clientDataJSON,
        signature: signatureBytes,
        challenge: toBuffer(challenge),
        r,
        s,
    }
}

/**
 * Find the byte offset of a substring in a string
 *
 * @param str - String to search in
 * @param substr - Substring to find
 * @returns Byte offset of substring
 */
const findByteOffset = (str: string, substr: string): number => {
    const index = str.indexOf(substr)
    if (index === -1) {
        throw new Error(`Substring "${substr}" not found in string`)
    }
    return Buffer.from(str.substring(0, index)).length
}

/**
 * Encode WebAuthnAuth struct for contract call
 *
 * This creates the bytes data that PasskeyWallet.execute() expects as the
 * webAuthnSignature parameter.
 *
 * @param assertion - WebAuthn assertion from createWebAuthnAssertion
 * @returns ABI-encoded WebAuthnAuth struct as Hex string
 */
export const encodeWebAuthnAuth = (assertion: WebAuthnAssertion): Hex => {
    // Find challenge location in clientDataJSON
    const challengeLocation = findByteOffset(assertion.clientDataJSON, '"challenge"')

    // Find responseType location in clientDataJSON
    const responseTypeLocation = findByteOffset(assertion.clientDataJSON, '"type"')

    // Encode as WebAuthnAuth struct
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
                authenticatorData: `0x${assertion.authenticatorData.toString('hex')}`,
                clientDataJSON: assertion.clientDataJSON,
                challengeLocation: BigInt(challengeLocation),
                responseTypeLocation: BigInt(responseTypeLocation),
                r: assertion.r,
                s: assertion.s,
            },
        ],
    )
}

/**
 * Create message hash for PasskeyWallet.execute()
 *
 * This matches the message hash created in the contract:
 * keccak256(abi.encodePacked(
 *   "\x19\x01",
 *   chainId,
 *   walletAddress,
 *   to,
 *   value,
 *   data,
 *   gasLimit,
 *   deadline,
 *   nonce
 * ))
 *
 * @param params - Transaction parameters
 * @returns Message hash as Buffer
 */
export const createExecuteMessageHash = ({
    chainId,
    walletAddress,
    to,
    value,
    data,
    gasLimit,
    deadline,
    nonce,
}: {
    chainId: bigint | number
    walletAddress: Hex
    to: Hex
    value: bigint
    data: Hex
    gasLimit: bigint
    deadline: bigint | number
    nonce: bigint
}): Buffer => {
    // EIP-191 domain separator + packed encoding (matches abi.encodePacked)
    // Note: abi.encodePacked packs tightly without padding between values
    // - bytes2: 2 bytes
    // - uint256: 32 bytes (big-endian)
    // - address: 20 bytes (raw address, no padding)
    // - bytes: raw data (no length prefix, no padding)
    const packed = concat([
        toBytes('0x1901'), // bytes2
        numberToBytes(BigInt(chainId), { size: 32 }), // uint256
        toBytes(walletAddress.toLowerCase() as Hex), // address (already 20 bytes)
        toBytes(to.toLowerCase() as Hex), // address (already 20 bytes)
        numberToBytes(value, { size: 32 }), // uint256
        data === '0x' ? new Uint8Array(0) : toBytes(data), // bytes (empty if 0x)
        numberToBytes(gasLimit, { size: 32 }), // uint256
        numberToBytes(BigInt(deadline), { size: 32 }), // uint256
        numberToBytes(nonce, { size: 32 }), // uint256
    ])

    return toBuffer(Buffer.from(keccak256(packed).slice(2), 'hex'))
}

/**
 * Helper to get current timestamp + offset
 *
 * @param secondsFromNow - Seconds to add to current time (default: 3600 = 1 hour)
 * @returns Unix timestamp
 */
export const getDeadline = (secondsFromNow = 3600): number => {
    return Math.floor(Date.now() / 1000) + secondsFromNow
}

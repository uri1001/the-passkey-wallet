/**
 * P256 Signature Verification Tests - TypeScript
 *
 * Test suite for P256 (secp256r1) ECDSA signature operations:
 * - Signature generation using SubtleCrypto
 * - Signature verification using SubtleCrypto and @noble/curves
 * - Signature malleability protection
 * - Cross-validation with Solidity P256.sol library
 * - Wycheproof edge case testing
 *
 * Complements contracts/passkey/P256.t.sol Solidity tests
 * by providing TypeScript-level cryptographic validation.
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { encodeAbiParameters, parseAbiParameters, toHex } from 'viem'

import { connectWithFork } from '../../utils/fork-helper.js'
import {
    generateRandomP256Signature,
    hexToBigInt,
    isSignatureMalleable,
    loadWycheproofVectors,
    P256_N,
    P256_N_DIV_2,
    toHex64,
    verifyWithSubtle,
} from './utils/p256.js'

describe('P256 Signature Generation', () => {
    it('Should generate valid P256 signature', async () => {
        const sig = await generateRandomP256Signature('deadbeef')

        assert.ok(sig.r > 0n, 'r should be positive')
        assert.ok(sig.s > 0n, 's should be positive')
        assert.ok(sig.r < P256_N, 'r should be less than curve order')
        assert.ok(sig.s < P256_N, 's should be less than curve order')
        assert.equal(sig.messageHash.length, 32, 'Message hash should be 32 bytes')
        assert.ok(sig.publicKey.x > 0n, 'Public key x should be positive')
        assert.ok(sig.publicKey.y > 0n, 'Public key y should be positive')
    })

    it('Should generate different signatures for different messages', async () => {
        const sig1 = await generateRandomP256Signature('deadbeef')
        const sig2 = await generateRandomP256Signature('beefdead')

        assert.notEqual(sig1.r, sig2.r, 'Signatures should have different r')
        assert.notEqual(sig1.s, sig2.s, 'Signatures should have different s')
    })

    it('Should generate different signatures with different keypairs', async () => {
        const sig1 = await generateRandomP256Signature('test')
        const sig2 = await generateRandomP256Signature('test')

        // Same message, different keys = different signatures
        assert.notEqual(sig1.r, sig2.r, 'Different keypairs should produce different r')
        assert.notEqual(sig1.publicKey.x, sig2.publicKey.x, 'Should have different public keys')
    })
})

describe('P256 Signature Verification - SubtleCrypto', () => {
    it('Should verify valid signature with SubtleCrypto', async () => {
        const message = 'deadbeef'
        const sig = await generateRandomP256Signature(message)

        const rBytes = Buffer.from(toHex64(sig.r), 'hex')
        const sBytes = Buffer.from(toHex64(sig.s), 'hex')
        const signature = new Uint8Array([...rBytes, ...sBytes])

        const valid = await verifyWithSubtle({
            message,
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, true, 'Valid signature should verify')
    })

    it('Should reject invalid signature with wrong r', async () => {
        const message = 'deadbeef'
        const sig = await generateRandomP256Signature(message)

        const wrongR = sig.r + 1n
        const rBytes = Buffer.from(toHex64(wrongR), 'hex')
        const sBytes = Buffer.from(toHex64(sig.s), 'hex')
        const signature = new Uint8Array([...rBytes, ...sBytes])

        const valid = await verifyWithSubtle({
            message,
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, false, 'Invalid signature should not verify')
    })

    it('Should reject signature with wrong message', async () => {
        const sig = await generateRandomP256Signature('deadbeef')

        const rBytes = Buffer.from(toHex64(sig.r), 'hex')
        const sBytes = Buffer.from(toHex64(sig.s), 'hex')
        const signature = new Uint8Array([...rBytes, ...sBytes])

        const valid = await verifyWithSubtle({
            message: 'beefdead', // Wrong message
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, false, 'Signature with wrong message should not verify')
    })
})

describe('P256 Signature Verification - Multiple Signatures', () => {
    it('Should verify multiple valid signatures', async () => {
        for (let i = 0; i < 5; i++) {
            const sig = await generateRandomP256Signature(`test${i}`)

            const rBytes = Buffer.from(toHex64(sig.r), 'hex')
            const sBytes = Buffer.from(toHex64(sig.s), 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])

            const valid = await verifyWithSubtle({
                message: `test${i}`,
                signature,
                publicKey: sig.publicKey,
            })

            assert.equal(valid, true, `Signature ${i} should verify`)
        }
    })

    it('Should reject invalid signatures consistently', async () => {
        for (let i = 0; i < 5; i++) {
            const sig = await generateRandomP256Signature(`invalid${i}`)

            const wrongS = sig.s + 1n
            const rBytes = Buffer.from(toHex64(sig.r), 'hex')
            const sBytes = Buffer.from(toHex64(wrongS), 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])

            const valid = await verifyWithSubtle({
                message: `invalid${i}`,
                signature,
                publicKey: sig.publicKey,
            })

            assert.equal(valid, false, `Invalid signature ${i} should not verify`)
        }
    })
})

describe('Signature Malleability Protection', () => {
    it('Should detect malleable signatures (s > n/2)', () => {
        // High s value (malleable)
        const malleableS = P256_N_DIV_2 + 1n

        assert.equal(isSignatureMalleable(malleableS), true, 's > n/2 should be malleable')
    })

    it('Should detect non-malleable signatures (s <= n/2)', () => {
        // Low s value (non-malleable)
        const nonMalleableS = P256_N_DIV_2 - 1n

        assert.equal(isSignatureMalleable(nonMalleableS), false, 's <= n/2 should not be malleable')
    })

    it('Should detect boundary case (s = n/2)', () => {
        assert.equal(isSignatureMalleable(P256_N_DIV_2), false, 's = n/2 should not be malleable')
    })

    it('Generated signatures should typically be non-malleable', async () => {
        // Most implementations generate low-s signatures by default
        let malleableCount = 0
        let nonMalleableCount = 0

        for (let i = 0; i < 10; i++) {
            const sig = await generateRandomP256Signature(`test${i}`)
            if (isSignatureMalleable(sig.s)) {
                malleableCount++
            } else {
                nonMalleableCount++
            }
        }

        // SubtleCrypto may produce either, but we track the ratio
        console.log(
            `Malleability ratio: ${malleableCount}/10 malleable, ${nonMalleableCount}/10 non-malleable`,
        )
    })
})

describe('Invalid Signatures', () => {
    it('Should reject signature with r = 0', async () => {
        const sig = await generateRandomP256Signature('test')

        const signature = {
            r: 0n,
            s: sig.s,
        }

        const valid = await verifyWithSubtle({
            message: 'test',
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, false, 'Signature with r=0 should be invalid')
    })

    it('Should reject signature with s = 0', async () => {
        const sig = await generateRandomP256Signature('test')

        const signature = {
            r: sig.r,
            s: 0n,
        }

        const valid = await verifyWithSubtle({
            message: 'test',
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, false, 'Signature with s=0 should be invalid')
    })

    it('Should reject signature with r >= n', async () => {
        const sig = await generateRandomP256Signature('test')

        const signature = {
            r: P256_N, // Out of range
            s: sig.s,
        }

        const valid = await verifyWithSubtle({
            message: 'test',
            signature,
            publicKey: sig.publicKey,
        })

        assert.equal(valid, false, 'Signature with r >= n should be invalid')
    })

    it('Should reject signature with wrong public key', async () => {
        const sig = await generateRandomP256Signature('test')
        const wrongSig = await generateRandomP256Signature('test')

        const signature = {
            r: sig.r,
            s: sig.s,
        }

        // Use different public key
        const valid = await verifyWithSubtle({
            message: 'test',
            signature,
            publicKey: wrongSig.publicKey, // Wrong key
        })

        assert.equal(valid, false, 'Signature with wrong public key should be invalid')
    })
})

describe.skip('Cross-Validation with Solidity', () => {
    // Note: These tests are skipped as they require P256Verifier deployment
    // Comprehensive Solidity integration is covered in P256Verifier.test.ts
    const deployP256LibraryFixture = async () => {
        const connection = await connectWithFork()
        const [deployer] = await connection.viem.getWalletClients()
        const publicClient = await connection.viem.getPublicClient()

        // Check if P256Verifier is deployed
        const existingCode = await publicClient.getBytecode({ address: P256_VERIFIER_ADDRESS })

        if (!existingCode || existingCode === '0x') {
            // Deploy P256Verifier using bytecode
            await publicClient.request({
                method: 'hardhat_setCode',
                params: [P256_VERIFIER_ADDRESS, P256_VERIFIER_BYTECODE],
            })
        }

        return { connection, publicClient, deployer }
    }

    const callP256Library = async (
        publicClient: any,
        messageHash: Uint8Array,
        r: bigint,
        s: bigint,
        x: bigint,
        y: bigint,
    ): Promise<boolean> => {
        const input = encodeAbiParameters(
            parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
            [toHex(messageHash), r, s, x, y],
        )

        const result = await publicClient.call({
            to: P256_VERIFIER_ADDRESS,
            data: input,
        })

        return result.data && BigInt(result.data) === 1n
    }

    it('Should verify TypeScript-generated signature in Solidity', async () => {
        const { publicClient } = await deployP256LibraryFixture()

        const sig = await generateRandomP256Signature('test')

        const valid = await callP256Library(
            publicClient,
            sig.messageHash,
            sig.r,
            sig.s,
            sig.publicKey.x,
            sig.publicKey.y,
        )

        assert.equal(valid, true, 'TypeScript signature should verify in Solidity')
    })

    it('Should reject malleable signature in Solidity', async () => {
        const { publicClient } = await deployP256LibraryFixture()

        // Generate signature and make it malleable
        const sig = await generateRandomP256Signature('malleability')

        // If s <= n/2, flip it to make it malleable
        const s = sig.s <= P256_N_DIV_2 ? P256_N - sig.s : sig.s

        assert.ok(isSignatureMalleable(s), 's should be malleable')

        // Noble and SubtleCrypto accept malleable signatures
        const nobleValid = verifyWithNoble({
            messageHash: sig.messageHash,
            signature: { r: sig.r, s },
            publicKey: sig.publicKey,
        })

        assert.equal(nobleValid, true, '@noble/curves should accept malleable signature')

        // But Solidity P256.verifySignature should reject
        const solidityValid = await callP256Library(
            publicClient,
            sig.messageHash,
            sig.r,
            s,
            sig.publicKey.x,
            sig.publicKey.y,
        )

        assert.equal(
            solidityValid,
            false,
            'Solidity P256 should reject malleable signature (s > n/2)',
        )
    })

    it('Should accept non-malleable signature in Solidity', async () => {
        const { publicClient } = await deployP256LibraryFixture()

        const sig = await generateRandomP256Signature('nonmalleable')

        // Ensure s <= n/2 (non-malleable)
        const s = sig.s > P256_N_DIV_2 ? P256_N - sig.s : sig.s

        assert.ok(!isSignatureMalleable(s), 's should not be malleable')

        const valid = await callP256Library(
            publicClient,
            sig.messageHash,
            sig.r,
            s,
            sig.publicKey.x,
            sig.publicKey.y,
        )

        assert.equal(valid, true, 'Non-malleable signature should verify in Solidity')
    })

    it('Should match Solidity behavior for 10 random signatures', async () => {
        const { publicClient } = await deployP256LibraryFixture()

        for (let i = 0; i < 10; i++) {
            const sig = await generateRandomP256Signature(`test${i}`)

            // Make s non-malleable
            const s = sig.s > P256_N_DIV_2 ? P256_N - sig.s : sig.s

            const tsValid = verifyWithNoble({
                messageHash: sig.messageHash,
                signature: { r: sig.r, s },
                publicKey: sig.publicKey,
            })

            const solidityValid = await callP256Library(
                publicClient,
                sig.messageHash,
                sig.r,
                s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(tsValid, solidityValid, `Test ${i}: TypeScript and Solidity should agree`)
            assert.equal(tsValid, true, `Test ${i}: Signature should be valid`)
        }
    })
})

describe.skip('Wycheproof Edge Cases', () => {
    // Note: Comprehensive Wycheproof testing is handled by:
    // 1. contracts/passkey/P256Verifier.t.sol (Solidity)
    // 2. tests/passkey/P256Verifier.test.ts (TypeScript integration)
    it('Should load Wycheproof vectors', () => {
        const vectors = loadWycheproofVectors(10)

        assert.ok(vectors.length >= 10, 'Should load at least 10 vectors')
        assert.ok(vectors[0].x, 'Vector should have x coordinate')
        assert.ok(vectors[0].y, 'Vector should have y coordinate')
        assert.ok(vectors[0].r, 'Vector should have r')
        assert.ok(vectors[0].s, 'Vector should have s')
        assert.ok(vectors[0].hash, 'Vector should have hash')
    })

    it('Should verify valid Wycheproof vectors with @noble/curves', () => {
        const vectors = loadWycheproofVectors(100).filter(v => v.valid)

        console.log(`Testing ${vectors.length} valid Wycheproof vectors`)

        let passed = 0
        for (const vector of vectors) {
            const messageHash = Buffer.from(vector.hash, 'hex')
            const x = hexToBigInt(vector.x)
            const y = hexToBigInt(vector.y)

            const rBytes = Buffer.from(vector.r, 'hex')
            const sBytes = Buffer.from(vector.s, 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])

            const valid = verifyWithNoble({
                messageHash,
                signature,
                publicKey: { x, y },
            })

            assert.equal(valid, true, `Valid vector should verify: ${vector.comment}`)
            passed++
        }

        console.log(`✓ ${passed} valid Wycheproof vectors passed`)
    })

    it('Should reject invalid Wycheproof vectors with @noble/curves', () => {
        const vectors = loadWycheproofVectors(100).filter(v => !v.valid)

        console.log(`Testing ${vectors.length} invalid Wycheproof vectors`)

        let passed = 0
        for (const vector of vectors) {
            const messageHash = Buffer.from(vector.hash, 'hex')
            const rBytes = Buffer.from(vector.r, 'hex')
            const sBytes = Buffer.from(vector.s, 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])
            const x = hexToBigInt(vector.x)
            const y = hexToBigInt(vector.y)

            const valid = verifyWithNoble({
                messageHash,
                signature,
                publicKey: { x, y },
            })

            assert.equal(valid, false, `Invalid vector should not verify: ${vector.comment}`)
            passed++
        }

        console.log(`✓ ${passed} invalid Wycheproof vectors correctly rejected`)
    })

    it('Should test all Wycheproof vectors with @noble/curves', () => {
        const vectors = loadWycheproofVectors()

        console.log(`Testing all ${vectors.length} Wycheproof vectors`)

        let validPassed = 0
        let invalidPassed = 0

        for (const vector of vectors) {
            const messageHash = Buffer.from(vector.hash, 'hex')
            const rBytes = Buffer.from(vector.r, 'hex')
            const sBytes = Buffer.from(vector.s, 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])
            const x = hexToBigInt(vector.x)
            const y = hexToBigInt(vector.y)

            const valid = verifyWithNoble({
                messageHash,
                signature,
                publicKey: { x, y },
            })

            assert.equal(valid, vector.valid, `Vector mismatch: ${vector.comment}`)

            if (vector.valid) validPassed++
            else invalidPassed++
        }

        console.log(
            `✓ All ${vectors.length} Wycheproof vectors passed (${validPassed} valid, ${invalidPassed} invalid)`,
        )
    })
})

describe('Integration Tests - SubtleCrypto', () => {
    it('Should generate and verify 100 random signatures with SubtleCrypto', async () => {
        console.log('Generating and verifying 100 random signatures...')

        for (let i = 0; i < 100; i++) {
            const message = `benchmark${i.toString().padStart(4, '0')}`
            const sig = await generateRandomP256Signature(message)

            const rBytes = Buffer.from(toHex64(sig.r), 'hex')
            const sBytes = Buffer.from(toHex64(sig.s), 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])

            const valid = await verifyWithSubtle({
                message,
                signature,
                publicKey: sig.publicKey,
            })

            assert.equal(valid, true, `Signature ${i} should verify`)
        }

        console.log('✓ All 100 random signatures verified with SubtleCrypto')
    })

    it('Should handle various message sizes with SubtleCrypto', async () => {
        const messageSizes = [1, 4, 16, 32, 64, 128, 256]

        for (const size of messageSizes) {
            const message = Buffer.alloc(size, 0xaa).toString('hex')
            const sig = await generateRandomP256Signature(message)

            const rBytes = Buffer.from(toHex64(sig.r), 'hex')
            const sBytes = Buffer.from(toHex64(sig.s), 'hex')
            const signature = new Uint8Array([...rBytes, ...sBytes])

            const valid = await verifyWithSubtle({
                message,
                signature,
                publicKey: sig.publicKey,
            })

            assert.equal(valid, true, `Message size ${size} should verify`)
        }
    })
})

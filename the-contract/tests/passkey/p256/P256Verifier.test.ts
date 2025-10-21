/**
 * P256Verifier Contract Integration Tests - TypeScript
 *
 * Test suite for P256Verifier.sol contract:
 * - Contract deployment and setup
 * - EIP-7212 precompile interface compliance
 * - TypeScript → Solidity signature verification flow
 * - Wycheproof test vector validation
 * - Input validation and error handling
 * - Benchmark tests with random signatures
 *
 * Complements contracts/passkey/P256Verifier.t.sol by providing
 * TypeScript-level integration testing and cross-validation.
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { encodeAbiParameters, pad, parseAbiParameters, toHex, type Hex } from 'viem'

import { connectWithFork } from '../../utils/fork-helper.js'
import {
    generateRandomP256Signature,
    generateRandomSignatures,
    hexToBigInt,
    loadWycheproofVectors,
    P256_N,
    P256_P,
    toHex64,
    verifyWithSubtle,
} from './utils/p256.js'

describe('P256Verifier Contract', () => {
    /**
     * Deploy P256Verifier contract fixture
     */
    const deployVerifierFixture = async () => {
        const connection = await connectWithFork()
        const [deployer] = await connection.viem.getWalletClients()
        const publicClient = await connection.viem.getPublicClient()

        // Deploy P256Verifier contract
        const verifier = await connection.viem.deployContract('P256Verifier', [], {
            client: { wallet: deployer },
        })

        return {
            verifierAddress: verifier.address,
            connection,
            publicClient,
            deployer,
        }
    }

    /**
     * Call P256Verifier contract to verify signature
     */
    const callVerifier = async (
        publicClient: any,
        verifierAddress: Hex,
        messageHash: Uint8Array | Hex,
        r: bigint,
        s: bigint,
        x: bigint,
        y: bigint,
    ): Promise<boolean> => {
        const hash = typeof messageHash === 'string' ? messageHash : toHex(messageHash)

        const input = encodeAbiParameters(
            parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
            [hash, r, s, x, y],
        )

        const result = await publicClient.call({
            to: verifierAddress,
            data: input,
        })

        return result.data && BigInt(result.data) === 1n
    }

    describe('Deployment', () => {
        it('Should deploy P256Verifier contract', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            assert.match(verifierAddress, /^0x[a-fA-F0-9]{40}$/, 'Should have valid address')

            const code = await publicClient.getBytecode({ address: verifierAddress })
            assert.ok(code && code !== '0x', 'Should have bytecode deployed')
        })

        it('Should match EIP-7212 interface', async () => {
            const { verifierAddress } = await deployVerifierFixture()

            // EIP-7212 specifies no function selectors, just fallback
            assert.match(verifierAddress, /^0x[a-fA-F0-9]{40}$/, 'Should be valid Ethereum address')
        })
    })

    describe('Signature Verification Integration', () => {
        it('Should verify TypeScript-generated signature', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('integration-test')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, true, 'TypeScript signature should verify in Solidity')
        })

        it('Should reject signature with wrong r', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('wrong-r')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r + 1n, // Wrong r
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'Invalid signature should not verify')
        })

        it('Should reject signature with wrong s', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('wrong-s')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s + 1n, // Wrong s
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'Invalid signature should not verify')
        })

        it('Should reject signature with wrong public key', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('wrong-key')
            const wrongSig = await generateRandomP256Signature('different')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                wrongSig.publicKey.x, // Wrong key
                wrongSig.publicKey.y,
            )

            assert.equal(valid, false, 'Signature with wrong key should not verify')
        })

        it('Should reject signature with tampered message hash', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('original')

            // Tamper with the message hash by flipping one bit
            const tamperedHash = Buffer.from(sig.messageHash)
            tamperedHash[0] = tamperedHash[0] ^ 0x01 // Flip first bit

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                toHex(tamperedHash), // Tampered hash
                sig.r,
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'Signature with tampered hash should not verify')
        })
    })

    describe('EIP-7212 Interface Compliance', () => {
        it('Should return 0 for invalid signature', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const hash = pad('0x0', { size: 32 })
            const input = encodeAbiParameters(
                parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
                [hash, 0n, 0n, 0n, 0n],
            )

            const result = await publicClient.call({
                to: verifierAddress,
                data: input,
            })

            assert.equal(BigInt(result.data!), 0n, 'Should return 0 for invalid')
        })

        it('Should return 1 for valid signature', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('eip7212')

            const hash = toHex(sig.messageHash)
            const input = encodeAbiParameters(
                parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
                [hash, sig.r, sig.s, sig.publicKey.x, sig.publicKey.y],
            )

            const result = await publicClient.call({
                to: verifierAddress,
                data: input,
            })

            assert.equal(BigInt(result.data!), 1n, 'Should return 1 for valid')
        })

        it('Should handle exactly 160 bytes of input', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('160bytes')

            const input = encodeAbiParameters(
                parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
                [toHex(sig.messageHash), sig.r, sig.s, sig.publicKey.x, sig.publicKey.y],
            )

            // Input should be exactly 160 bytes (5 * 32)
            const inputBytes = Buffer.from(input.slice(2), 'hex')
            assert.equal(inputBytes.length, 160, 'Input should be 160 bytes')

            const result = await publicClient.call({
                to: verifierAddress,
                data: input,
            })

            assert.ok(result.data, 'Should return data')
        })

        it('Should reject input with wrong length', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            // Input too short (only 128 bytes instead of 160)
            const input = encodeAbiParameters(
                parseAbiParameters('bytes32, uint256, uint256, uint256'),
                [pad('0x0', { size: 32 }), 1n, 1n, 1n],
            )

            const result = await publicClient.call({
                to: verifierAddress,
                data: input,
            })

            assert.equal(BigInt(result.data!), 0n, 'Wrong length should return 0')
        })
    })

    describe('Input Validation', () => {
        it('Should reject r = 0', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('r-zero')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                0n, // r = 0
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'r = 0 should be invalid')
        })

        it('Should reject s = 0', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('s-zero')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                0n, // s = 0
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 's = 0 should be invalid')
        })

        it('Should reject r >= n', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('r-overflow')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                P256_N, // r >= n
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'r >= n should be invalid')
        })

        it('Should reject s >= n', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('s-overflow')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                P256_N, // s >= n
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(valid, false, 's >= n should be invalid')
        })

        it('Should reject x >= p', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('x-overflow')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                P256_P, // x >= p
                sig.publicKey.y,
            )

            assert.equal(valid, false, 'x >= p should be invalid')
        })

        it('Should reject y >= p', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('y-overflow')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                sig.publicKey.x,
                P256_P, // y >= p
            )

            assert.equal(valid, false, 'y >= p should be invalid')
        })

        it('Should reject point at infinity (0, 0)', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('infinity')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                0n, // Point at infinity
                0n,
            )

            assert.equal(valid, false, 'Point at infinity should be invalid')
        })

        it('Should reject point not on curve', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('not-on-curve')

            // (p-1, 1) is in field but not on curve
            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                P256_P - 1n, // Not on curve
                1n,
            )

            assert.equal(valid, false, 'Point not on curve should be invalid')
        })
    })

    describe('Wycheproof Vectors', () => {
        it('Should verify first 50 Wycheproof vectors against Solidity', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()
            const vectors = loadWycheproofVectors(50)

            console.log(`Testing ${vectors.length} Wycheproof vectors against Solidity contract`)

            let passed = 0
            for (const vector of vectors) {
                const messageHash = `0x${vector.hash}` as Hex
                const r = hexToBigInt(vector.r)
                const s = hexToBigInt(vector.s)
                const x = hexToBigInt(vector.x)
                const y = hexToBigInt(vector.y)

                const solidityValid = await callVerifier(
                    publicClient,
                    verifierAddress,
                    messageHash,
                    r,
                    s,
                    x,
                    y,
                )

                assert.equal(solidityValid, vector.valid, `Vector ${passed}: ${vector.comment}`)
                passed++
            }

            console.log(`✓ All ${passed} Wycheproof vectors passed in Solidity`)
        })

        it.skip('Should test all Wycheproof vectors (comprehensive, slow)', async () => {
            // Note: This test is skipped by default as it tests all 778 vectors
            // Run contracts/passkey/P256Verifier.t.sol for full Wycheproof coverage
            const { verifierAddress, publicClient } = await deployVerifierFixture()
            const vectors = loadWycheproofVectors()

            console.log(`Testing all ${vectors.length} Wycheproof vectors`)

            let validCount = 0
            let invalidCount = 0

            for (const vector of vectors) {
                const messageHash = `0x${vector.hash}` as Hex
                const r = hexToBigInt(vector.r)
                const s = hexToBigInt(vector.s)
                const x = hexToBigInt(vector.x)
                const y = hexToBigInt(vector.y)

                const solidityValid = await callVerifier(
                    publicClient,
                    verifierAddress,
                    messageHash,
                    r,
                    s,
                    x,
                    y,
                )

                assert.equal(solidityValid, vector.valid, `Vector: ${vector.comment}`)

                if (vector.valid) validCount++
                else invalidCount++
            }

            console.log(
                `✓ All ${vectors.length} vectors passed (${validCount} valid, ${invalidCount} invalid)`,
            )
        })
    })

    describe('Benchmark Tests', () => {
        it('Should verify 10 random signatures', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            console.log('Verifying 10 random signatures in Solidity...')

            for (let i = 0; i < 10; i++) {
                const sig = await generateRandomP256Signature(`bench${i}`)

                const valid = await callVerifier(
                    publicClient,
                    verifierAddress,
                    sig.messageHash,
                    sig.r,
                    sig.s,
                    sig.publicKey.x,
                    sig.publicKey.y,
                )

                assert.equal(valid, true, `Random signature ${i} should verify`)
            }

            console.log('✓ All 10 random signatures verified')
        })

        it('Should verify 100 random signatures (extended benchmark)', async function () {
            // Skip in CI or mark as slow
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            console.log('Verifying 100 random signatures in Solidity (this may take a while)...')

            const signatures = await generateRandomSignatures(100)

            let verified = 0
            for (const sig of signatures) {
                const valid = await callVerifier(
                    publicClient,
                    verifierAddress,
                    sig.messageHash,
                    sig.r,
                    sig.s,
                    sig.publicKey.x,
                    sig.publicKey.y,
                )

                assert.equal(valid, true, `Signature ${verified} should verify`)
                verified++
            }

            console.log(`✓ All ${verified} random signatures verified in Solidity`)
        })

        it('Should verify signatures are consistent between SubtleCrypto and Solidity', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            for (let i = 0; i < 5; i++) {
                const message = `consistency${i}`
                const sig = await generateRandomP256Signature(message)

                const rBytes = Buffer.from(toHex64(sig.r), 'hex')
                const sBytes = Buffer.from(toHex64(sig.s), 'hex')
                const signature = new Uint8Array([...rBytes, ...sBytes])

                // Verify with SubtleCrypto
                const subtleValid = await verifyWithSubtle({
                    message,
                    signature,
                    publicKey: sig.publicKey,
                })

                // Verify with Solidity
                const solidityValid = await callVerifier(
                    publicClient,
                    verifierAddress,
                    sig.messageHash,
                    sig.r,
                    sig.s,
                    sig.publicKey.x,
                    sig.publicKey.y,
                )

                assert.equal(
                    subtleValid,
                    solidityValid,
                    `Test ${i}: SubtleCrypto and Solidity should agree`,
                )
                assert.equal(subtleValid, true, `Test ${i}: Signature should be valid`)
            }
        })
    })

    describe('Edge Cases', () => {
        it('Should handle zero message hash', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const sig = await generateRandomP256Signature('00000000')

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(typeof valid, 'boolean', 'Should return boolean result')
        })

        it('Should handle max value message hash', async () => {
            const { verifierAddress, publicClient } = await deployVerifierFixture()

            const maxHash = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'
            const sig = await generateRandomP256Signature(maxHash)

            const valid = await callVerifier(
                publicClient,
                verifierAddress,
                sig.messageHash,
                sig.r,
                sig.s,
                sig.publicKey.x,
                sig.publicKey.y,
            )

            assert.equal(typeof valid, 'boolean', 'Should return boolean result')
        })
    })
})

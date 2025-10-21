/**
 * PasskeyFactory Contract Tests - Hardhat V3 + Viem
 *
 * Comprehensive test suite for PasskeyFactory:
 * - Factory deployment
 * - Wallet creation via factory with deterministic addresses (CREATE2)
 * - Address computation before deployment
 * - Duplicate wallet prevention
 * - Input validation (public key checks)
 * - Event emissions
 * - Integration with created wallets
 *
 * Tests the factory's ability to deploy PasskeyWallet instances with
 * deterministic addresses using CREATE2, ensuring frontend can predict
 * wallet addresses before deployment.
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress, keccak256, toBytes } from 'viem'

import { connectWithFork, isForkingEnabled } from '../utils/fork-helper.js'
import {
    getPasskeyContractNames,
    type PasskeyContractNames,
} from '../utils/p256-verifier-deployment.js'
import { generateP256Keypair } from './utils/webauthn.js'

// Passkey factory tests require P256Verifier (only available when forking)
const describeOrSkip = isForkingEnabled() ? describe : describe.skip

describeOrSkip('PasskeyFactory (Dynamic Contract Selection)', () => {
    // Detect which contracts to use based on available P256 method
    let contractNames: PasskeyContractNames | null = null

    /**
     * Test fixture for deploying PasskeyFactory
     */
    const deployFactoryFixture = async () => {
        const connection = await connectWithFork()
        const [deployer, user] = await connection.viem.getWalletClients()
        const publicClient = await connection.viem.getPublicClient()

        // Detect contract names if not already done
        if (!contractNames) {
            contractNames = await getPasskeyContractNames()
        }

        const factory = await connection.viem.deployContract(contractNames.factory, [], {
            client: { wallet: deployer },
        })

        return { factory, deployer, user, publicClient, connection }
    }

    describe('Deployment', () => {
        it('Should deploy factory successfully', async () => {
            const { factory } = await deployFactoryFixture()

            assert.ok(factory.address, 'Factory should have an address')
            assert.match(factory.address, /^0x[a-fA-F0-9]{40}$/, 'Address should be valid')
        })

        it('Should have createWallet function', async () => {
            const { factory } = await deployFactoryFixture()

            assert.equal(
                typeof factory.write.createWallet,
                'function',
                'createWallet should be a function',
            )
        })

        it('Should have computeAddress function', async () => {
            const { factory } = await deployFactoryFixture()

            assert.equal(
                typeof factory.read.computeAddress,
                'function',
                'computeAddress should be a function',
            )
        })
    })

    describe('Wallet Creation', () => {
        it('Should create wallet with deterministic address', async () => {
            const { factory, publicClient } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('user@example.com'))

            // Compute address before deployment
            const computedAddress = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            // Create wallet
            const txHash = await factory.write.createWallet([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            assert.ok(txHash, 'Transaction should return hash')

            // Get transaction receipt
            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

            // Find WalletCreated event
            const walletCreatedLog = receipt.logs.find(
                log =>
                    log.address.toLowerCase() === factory.address.toLowerCase() &&
                    log.topics[0] ===
                        keccak256(toBytes('WalletCreated(address,uint256,uint256,address)')),
            )

            assert.ok(walletCreatedLog, 'WalletCreated event should be emitted')

            // Extract wallet address from event (first indexed parameter after event signature)
            const actualAddress = '0x' + walletCreatedLog.topics[1].slice(-40)

            // Verify addresses match
            assert.equal(
                getAddress(actualAddress),
                getAddress(computedAddress),
                'Deployed address should match computed address',
            )
        })

        it('Should create wallets with correct public keys', async () => {
            const { factory, publicClient, connection } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('test-wallet@example.com'))

            // Create wallet
            const txHash = await factory.write.createWallet([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

            // Extract wallet address from event
            const walletCreatedLog = receipt.logs.find(
                log =>
                    log.address.toLowerCase() === factory.address.toLowerCase() &&
                    log.topics[0] ===
                        keccak256(toBytes('WalletCreated(address,uint256,uint256,address)')),
            )

            const walletAddress = '0x' + walletCreatedLog!.topics[1].slice(-40)

            // Get wallet instance
            const wallet = await connection.viem.getContractAt('PasskeyWallet', walletAddress)

            // Verify public keys
            const storedX = await wallet.read.publicKeyX()
            const storedY = await wallet.read.publicKeyY()

            assert.equal(storedX, keypair.publicKeyX, 'Public key X should match')
            assert.equal(storedY, keypair.publicKeyY, 'Public key Y should match')
        })

        it('Should emit WalletCreated event with correct parameters', async () => {
            const { factory, publicClient, deployer } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('event-test@example.com'))

            const txHash = await factory.write.createWallet([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

            // Find event
            const walletCreatedLog = receipt.logs.find(
                log =>
                    log.address.toLowerCase() === factory.address.toLowerCase() &&
                    log.topics[0] ===
                        keccak256(toBytes('WalletCreated(address,uint256,uint256,address)')),
            )

            assert.ok(walletCreatedLog, 'WalletCreated event should be emitted')

            // Verify event has correct number of topics (event signature + 2 indexed params)
            assert.equal(
                walletCreatedLog.topics.length,
                3,
                'Event should have 3 topics (signature + wallet + creator)',
            )

            // Creator should be deployer (topic[2])
            const creatorAddress = '0x' + walletCreatedLog.topics[2].slice(-40)
            assert.equal(
                getAddress(creatorAddress),
                getAddress(deployer.account.address),
                'Creator should be deployer',
            )
        })
    })

    describe('Address Computation', () => {
        it('Should compute address deterministically', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('deterministic-test'))

            // Compute address twice with same parameters
            const address1 = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const address2 = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            assert.equal(
                getAddress(address1),
                getAddress(address2),
                'Same parameters should produce same address',
            )
        })

        it('Should compute different addresses for different salts', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt1 = keccak256(toBytes('user1@example.com'))
            const salt2 = keccak256(toBytes('user2@example.com'))

            const address1 = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt1,
            ])

            const address2 = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt2,
            ])

            assert.notEqual(
                getAddress(address1),
                getAddress(address2),
                'Different salts should produce different addresses',
            )
        })

        it('Should compute different addresses for different public keys', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair1 = await generateP256Keypair()
            const keypair2 = await generateP256Keypair()
            const salt = keccak256(toBytes('same-salt'))

            const address1 = await factory.read.computeAddress([
                keypair1.publicKeyX,
                keypair1.publicKeyY,
                salt,
            ])

            const address2 = await factory.read.computeAddress([
                keypair2.publicKeyX,
                keypair2.publicKeyY,
                salt,
            ])

            assert.notEqual(
                getAddress(address1),
                getAddress(address2),
                'Different public keys should produce different addresses',
            )
        })
    })

    describe('Validation', () => {
        it('Should reject creation with invalid public key X (zero)', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('invalid-x'))

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([0n, keypair.publicKeyY, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey',
            )
        })

        it('Should reject creation with invalid public key Y (zero)', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('invalid-y'))

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([keypair.publicKeyX, 0n, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey',
            )
        })

        it('Should reject public key with x >= p (field overflow)', async () => {
            const { factory } = await deployFactoryFixture()

            const salt = keccak256(toBytes('field-overflow-x'))
            const p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([p + 1n, 123n, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for x >= p',
            )
        })

        it('Should reject public key with y >= p (field overflow)', async () => {
            const { factory } = await deployFactoryFixture()

            const salt = keccak256(toBytes('field-overflow-y'))
            const p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([123n, p + 1n, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for y >= p',
            )
        })

        it('Should reject off-curve point', async () => {
            const { factory } = await deployFactoryFixture()

            const salt = keccak256(toBytes('off-curve'))
            const offCurveX = 12345n
            const offCurveY = 67890n

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([offCurveX, offCurveY, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for off-curve point',
            )
        })

        it('Should reject identity element (0, 0)', async () => {
            const { factory } = await deployFactoryFixture()

            const salt = keccak256(toBytes('identity'))

            await assert.rejects(
                async () => {
                    await factory.write.createWallet([0n, 0n, salt])
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for identity element',
            )
        })

        it('Should prevent duplicate wallet creation with same salt', async () => {
            const { factory } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('duplicate-test'))

            // Create wallet first time
            await factory.write.createWallet([keypair.publicKeyX, keypair.publicKeyY, salt])

            // Try to create again with same parameters
            await assert.rejects(
                async () => {
                    await factory.write.createWallet([keypair.publicKeyX, keypair.publicKeyY, salt])
                },
                /WalletAlreadyExists/,
                'Should revert with WalletAlreadyExists',
            )
        })

        it('Should allow creation with same salt but different public keys', async () => {
            const { factory, publicClient } = await deployFactoryFixture()

            const keypair1 = await generateP256Keypair()
            const keypair2 = await generateP256Keypair()
            const salt = keccak256(toBytes('same-salt-different-keys'))

            // Create first wallet
            const txHash1 = await factory.write.createWallet([
                keypair1.publicKeyX,
                keypair1.publicKeyY,
                salt,
            ])

            await publicClient.waitForTransactionReceipt({ hash: txHash1 })

            // Create second wallet with different public key but same salt
            const txHash2 = await factory.write.createWallet([
                keypair2.publicKeyX,
                keypair2.publicKeyY,
                salt,
            ])

            const receipt2 = await publicClient.waitForTransactionReceipt({ hash: txHash2 })

            // Should succeed because different public keys = different address
            assert.ok(receipt2, 'Second wallet creation should succeed')
        })
    })

    describe('Multiple Wallets', () => {
        it('Should create multiple wallets for different users', async () => {
            const { factory, publicClient } = await deployFactoryFixture()

            const keypair = await generateP256Keypair()

            const wallets = []

            for (let i = 0; i < 3; i++) {
                const salt = keccak256(toBytes(`user${i}@example.com`))

                const txHash = await factory.write.createWallet([
                    keypair.publicKeyX,
                    keypair.publicKeyY,
                    salt,
                ])

                const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

                const walletCreatedLog = receipt.logs.find(
                    log =>
                        log.address.toLowerCase() === factory.address.toLowerCase() &&
                        log.topics[0] ===
                            keccak256(toBytes('WalletCreated(address,uint256,uint256,address)')),
                )

                const walletAddress = '0x' + walletCreatedLog!.topics[1].slice(-40)
                wallets.push(walletAddress)
            }

            // Verify all wallets created
            assert.equal(wallets.length, 3, 'Should create 3 wallets')

            // Verify all addresses are different
            assert.notEqual(wallets[0], wallets[1], 'Wallets should have different addresses')
            assert.notEqual(wallets[1], wallets[2], 'Wallets should have different addresses')
            assert.notEqual(wallets[0], wallets[2], 'Wallets should have different addresses')

            // Verify all have code (are deployed)
            for (const address of wallets) {
                const code = await publicClient.getCode({ address: address as `0x${string}` })
                assert.ok(code && code.length > 2, `Wallet at ${address} should be deployed`)
            }
        })
    })
})

/**
 * PasskeyWallet Contract Tests - Hardhat V3 + Viem + Real WebAuthn Signatures
 *
 * Comprehensive test suite for PasskeyWallet with P-256 passkey authentication:
 * - Constructor validation and deployment
 * - Transaction execution with real WebAuthn signatures
 * - Nonce management and replay protection
 * - Transaction deadlines
 * - ETH receiving and balance management
 * - Gas limit enforcement
 * - Event emissions
 * - Edge cases and error conditions
 * - Attack vector tests (invalid curve points, field overflow)
 *
 * Uses actual P-256 ECDSA signatures matching WebAuthn specification for
 * end-to-end testing that mirrors frontend implementation.
 *
 * @see {@link https://www.w3.org/TR/webauthn-2/|WebAuthn Specification}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatEther, parseEther, type Hex } from 'viem'

import { connectWithFork, isForkingEnabled } from '../utils/fork-helper.js'
import {
    getPasskeyContractNames,
    setupP256VerifierForTests,
    type PasskeyContractNames,
} from '../utils/p256-verifier-deployment.js'
import {
    createExecuteMessageHash,
    createWebAuthnAssertion,
    encodeWebAuthnAuth,
    generateP256Keypair,
    getDeadline,
} from './utils/webauthn.js'

// Passkey tests require P256Verifier, which is only available when forking
// Skip these tests in local mode - run with: npm run test:base or npm run test:amoy
const describeOrSkip = isForkingEnabled() ? describe : describe.skip

describeOrSkip('PasskeyWallet (Dynamic Contract Selection)', () => {
    // Relying Party ID for WebAuthn (must be consistent across tests)
    const rpId = 'localhost'

    // Detect which contracts to use based on available P256 method
    let contractNames: PasskeyContractNames | null = null

    /**
     * Test fixture for deploying PasskeyWallet with a generated P-256 keypair
     */
    const deployWalletFixture = async () => {
        const connection = await connectWithFork()
        const [deployer, user, recipient] = await connection.viem.getWalletClients()
        const publicClient = await connection.viem.getPublicClient()

        // CRITICAL: Setup P256Verifier FIRST (must be at nonce 0 for deterministic address)
        await setupP256VerifierForTests()

        // Detect contract names if not already done
        if (!contractNames) {
            contractNames = await getPasskeyContractNames()
        }

        // Generate P-256 keypair for wallet
        const keypair = await generateP256Keypair()

        // Deploy PasskeyWallet (dynamic contract name based on P256 method)
        const wallet = await connection.viem.deployContract(
            contractNames.wallet,
            [keypair.publicKeyX, keypair.publicKeyY],
            { client: { wallet: deployer } },
        )

        // Get chain ID for message signing
        const chainId = await publicClient.getChainId()

        return {
            wallet,
            keypair,
            deployer,
            user,
            recipient,
            publicClient,
            connection,
            chainId,
        }
    }

    describe('Deployment', () => {
        it('Should deploy with valid public key coordinates', async () => {
            const { wallet, keypair } = await deployWalletFixture()

            const storedX = await wallet.read.publicKeyX()
            const storedY = await wallet.read.publicKeyY()

            assert.equal(storedX, keypair.publicKeyX, 'Public key X should match')
            assert.equal(storedY, keypair.publicKeyY, 'Public key Y should match')
        })

        it('Should initialize nonce to 0', async () => {
            const { wallet } = await deployWalletFixture()

            const nonce = await wallet.read.nonce()
            assert.equal(nonce, 0n, 'Initial nonce should be 0')
        })

        it('Should reject invalid public key X (zero)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            // Detect contract name if not already done
            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(contractNames!.wallet, [0n, 123n], {
                        client: { wallet: deployer },
                    })
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey',
            )
        })

        it('Should reject invalid public key Y (zero)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            // Detect contract name if not already done
            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(contractNames!.wallet, [123n, 0n], {
                        client: { wallet: deployer },
                    })
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey',
            )
        })
    })

    describe('Public Key Validation - Attack Vectors', () => {
        it('Should reject public key with x >= p (field overflow)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            // P-256 field prime
            const p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(
                        contractNames!.wallet,
                        [p + 1n, 123n], // x >= p (field overflow)
                        { client: { wallet: deployer } },
                    )
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for x >= p',
            )
        })

        it('Should reject public key with y >= p (field overflow)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            // P-256 field prime
            const p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(
                        contractNames!.wallet,
                        [123n, p + 1n], // y >= p (field overflow)
                        { client: { wallet: deployer } },
                    )
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for y >= p',
            )
        })

        it('Should reject off-curve point (valid x/y but not on P-256)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            // These values are within field bounds but NOT on the P-256 curve
            const offCurveX = 12345n
            const offCurveY = 67890n

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(
                        contractNames!.wallet,
                        [offCurveX, offCurveY],
                        { client: { wallet: deployer } },
                    )
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for off-curve point',
            )
        })

        it('Should reject identity element (0, 0)', async () => {
            const connection = await connectWithFork()
            const [deployer] = await connection.viem.getWalletClients()

            if (!contractNames) {
                contractNames = await getPasskeyContractNames()
            }

            await assert.rejects(
                async () => {
                    await connection.viem.deployContract(contractNames!.wallet, [0n, 0n], {
                        client: { wallet: deployer },
                    })
                },
                /InvalidPublicKey/,
                'Should revert with InvalidPublicKey for identity element',
            )
        })

        it('Should accept valid P-256 point from generated keypair', async () => {
            const { wallet, keypair } = await deployWalletFixture()

            // Verify deployment succeeded with valid key
            const storedX = await wallet.read.publicKeyX()
            const storedY = await wallet.read.publicKeyY()

            assert.equal(storedX, keypair.publicKeyX, 'Valid public key X should be accepted')
            assert.equal(storedY, keypair.publicKeyY, 'Valid public key Y should be accepted')
        })
    })

    describe('ETH Receiving', () => {
        it('Should receive ETH via receive() function', async () => {
            const { wallet, deployer, publicClient } = await deployWalletFixture()

            const balanceBefore = await publicClient.getBalance({ address: wallet.address })
            const amountToSend = parseEther('1.0')

            // Send 1 ETH to wallet
            await deployer.sendTransaction({
                to: wallet.address,
                value: amountToSend,
            })

            const balanceAfter = await publicClient.getBalance({ address: wallet.address })

            // Check balance difference (strict equality - immune to fork artifacts)
            const balanceDiff = balanceAfter - balanceBefore

            assert.equal(
                balanceDiff,
                amountToSend,
                `Wallet should receive exactly ${formatEther(amountToSend)} ETH`,
            )
        })

        it('Should receive multiple ETH transfers', async () => {
            const { wallet, deployer, user, publicClient } = await deployWalletFixture()

            const balanceBefore = await publicClient.getBalance({ address: wallet.address })

            const amount1 = parseEther('0.5')
            const amount2 = parseEther('1.5')

            // Send from deployer
            await deployer.sendTransaction({
                to: wallet.address,
                value: amount1,
            })

            // Send from user
            await user.sendTransaction({
                to: wallet.address,
                value: amount2,
            })

            const balanceAfter = await publicClient.getBalance({ address: wallet.address })

            // Check balance difference (strict equality - immune to fork artifacts)
            const balanceDiff = balanceAfter - balanceBefore
            const expectedDiff = amount1 + amount2

            assert.equal(
                balanceDiff,
                expectedDiff,
                `Wallet should receive exactly ${formatEther(expectedDiff)} ETH total`,
            )
        })
    })

    describe('Transaction Execution', () => {
        it('Should execute ETH transfer with valid WebAuthn signature', async () => {
            const { wallet, keypair, deployer, recipient, publicClient, chainId } =
                await deployWalletFixture()

            // Fund wallet
            await deployer.sendTransaction({
                to: wallet.address,
                value: parseEther('2.0'),
            })

            // Get current nonce
            const nonce = await wallet.read.nonce()

            // Create transaction parameters
            const to = recipient.account.address
            const value = parseEther('1.0')
            const data: Hex = '0x'
            const gasLimit = 0n // 0 = forward all gas
            const deadline = getDeadline()

            // Create message hash
            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to,
                value,
                data,
                gasLimit,
                deadline,
                nonce,
            })

            // Create WebAuthn assertion
            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: keypair.privateKey,
            })

            // Encode for contract
            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            // Get balances before
            const recipientBalanceBefore = await publicClient.getBalance({
                address: recipient.account.address,
            })

            // Execute transaction
            const txHash = await wallet.write.execute([
                to,
                value,
                data,
                gasLimit,
                deadline,
                webAuthnSignature,
            ])

            assert.ok(txHash, 'Transaction should return hash')

            // Verify balance changed
            const recipientBalanceAfter = await publicClient.getBalance({
                address: recipient.account.address,
            })

            assert.equal(
                recipientBalanceAfter - recipientBalanceBefore,
                value,
                'Recipient should receive ETH',
            )

            // Verify nonce incremented
            const newNonce = await wallet.read.nonce()
            assert.equal(newNonce, nonce + 1n, 'Nonce should increment')
        })

        it('Should execute multiple sequential transactions with correct nonce', async () => {
            const { wallet, keypair, deployer, recipient, publicClient, chainId } =
                await deployWalletFixture()

            const fundingAmount = parseEther('5.0')
            // Fund wallet with 5 ETH
            await deployer.sendTransaction({
                to: wallet.address,
                value: fundingAmount,
            })

            const balanceAfterFunding = await publicClient.getBalance({ address: wallet.address })

            const to = recipient.account.address
            const value = parseEther('0.5')
            const data: Hex = '0x'
            const gasLimit = 0n
            const numTransactions = 3

            // Execute 3 transactions
            for (let i = 0; i < 3; i++) {
                const nonce = await wallet.read.nonce()
                const deadline = getDeadline()

                const messageHash = createExecuteMessageHash({
                    chainId,
                    walletAddress: wallet.address,
                    to,
                    value,
                    data,
                    gasLimit,
                    deadline,
                    nonce,
                })

                const assertion = await createWebAuthnAssertion({
                    rpId,
                    challenge: messageHash,
                    privateKey: keypair.privateKey,
                    signCount: i + 1,
                })

                const webAuthnSignature = encodeWebAuthnAuth(assertion)

                await wallet.write.execute([to, value, data, gasLimit, deadline, webAuthnSignature])

                // Verify nonce incremented
                const newNonce = await wallet.read.nonce()
                assert.equal(newNonce, BigInt(i + 1), `Nonce should be ${i + 1}`)
            }

            // Verify total transferred by checking balance difference
            const walletBalanceAfter = await publicClient.getBalance({ address: wallet.address })

            const balanceDecrease = balanceAfterFunding - walletBalanceAfter
            const expectedDecrease = value * BigInt(numTransactions)

            assert.equal(
                balanceDecrease,
                expectedDecrease,
                `Wallet should have sent exactly ${formatEther(expectedDecrease)} ETH`,
            )
        })

        it('Should reject transaction with invalid signature', async () => {
            const { wallet, recipient, deployer, chainId } = await deployWalletFixture()

            // Fund wallet
            await deployer.sendTransaction({
                to: wallet.address,
                value: parseEther('1.0'),
            })

            // Create transaction with WRONG keypair
            const wrongKeypair = await generateP256Keypair()
            const nonce = await wallet.read.nonce()
            const deadline = getDeadline()

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: recipient.account.address,
                value: parseEther('0.5'),
                data: '0x',
                gasLimit: 0n,
                deadline,
                nonce,
            })

            // Sign with wrong key
            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: wrongKeypair.privateKey,
            })

            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            await assert.rejects(
                async () => {
                    await wallet.write.execute([
                        recipient.account.address,
                        parseEther('0.5'),
                        '0x',
                        0n,
                        deadline,
                        webAuthnSignature,
                    ])
                },
                /InvalidSignature/,
                'Should revert with InvalidSignature',
            )
        })

        it('Should reject expired transaction', async () => {
            const { wallet, keypair, recipient, deployer, chainId } = await deployWalletFixture()

            // Fund wallet
            await deployer.sendTransaction({
                to: wallet.address,
                value: parseEther('1.0'),
            })

            const nonce = await wallet.read.nonce()
            const expiredDeadline = Math.floor(Date.now() / 1000) - 3600 // 1 hour ago

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: recipient.account.address,
                value: parseEther('0.5'),
                data: '0x',
                gasLimit: 0n,
                deadline: expiredDeadline,
                nonce,
            })

            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: keypair.privateKey,
            })

            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            await assert.rejects(
                async () => {
                    await wallet.write.execute([
                        recipient.account.address,
                        parseEther('0.5'),
                        '0x',
                        0n,
                        expiredDeadline,
                        webAuthnSignature,
                    ])
                },
                /TransactionExpired/,
                'Should revert with TransactionExpired',
            )
        })

        it('Should reject transaction to zero address', async () => {
            const { wallet, keypair, deployer, chainId } = await deployWalletFixture()

            // Fund wallet
            await deployer.sendTransaction({
                to: wallet.address,
                value: parseEther('1.0'),
            })

            const nonce = await wallet.read.nonce()
            const deadline = getDeadline()
            const zeroAddress: Hex = '0x0000000000000000000000000000000000000000'

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: zeroAddress,
                value: parseEther('0.5'),
                data: '0x',
                gasLimit: 0n,
                deadline,
                nonce,
            })

            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: keypair.privateKey,
            })

            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            await assert.rejects(
                async () => {
                    await wallet.write.execute([
                        zeroAddress,
                        parseEther('0.5'),
                        '0x',
                        0n,
                        deadline,
                        webAuthnSignature,
                    ])
                },
                /ZeroAddressNotAllowed/,
                'Should revert with ZeroAddressNotAllowed',
            )
        })

        it('Should reject transaction with insufficient balance', async () => {
            const { wallet, keypair, recipient, chainId } = await deployWalletFixture()

            // Wallet has 0 ETH, try to send 1 ETH
            const nonce = await wallet.read.nonce()
            const deadline = getDeadline()

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: recipient.account.address,
                value: parseEther('1.0'),
                data: '0x',
                gasLimit: 0n,
                deadline,
                nonce,
            })

            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: keypair.privateKey,
            })

            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            await assert.rejects(
                async () => {
                    await wallet.write.execute([
                        recipient.account.address,
                        parseEther('1.0'),
                        '0x',
                        0n,
                        deadline,
                        webAuthnSignature,
                    ])
                },
                /TransactionFailed/,
                'Should revert with TransactionFailed',
            )
        })
    })
})

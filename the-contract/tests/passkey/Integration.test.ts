/**
 * PasskeyWallet Integration Tests - End-to-End Scenarios
 *
 * Comprehensive integration testing combining PasskeyFactory and PasskeyWallet:
 * - Complete wallet lifecycle (create → fund → use)
 * - Nonce management across many transactions
 * - Multiple wallets operating simultaneously
 * - Gas cost benchmarking
 * - Real-world usage patterns
 *
 * These tests validate the complete system works together as expected
 * by the frontend implementation.
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatEther, keccak256, parseEther, toBytes } from 'viem'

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

// Passkey integration tests require P256Verifier (only available when forking)
const describeOrSkip = isForkingEnabled() ? describe : describe.skip

describeOrSkip('Integration Tests - End-to-End Passkey Wallet', () => {
    const rpId = 'localhost'

    // Detect which contracts to use based on available P256 method
    let contractNames: PasskeyContractNames | null = null

    /**
     * Setup P256 Verifier for local testing
     * Deploys P256Verifier contract for reliable testing
     */
    const setupP256Verifier = async () => {
        await setupP256VerifierForTests()

        // Detect contract names if not already done
        if (!contractNames) {
            contractNames = await getPasskeyContractNames()
        }
    }

    describe('Complete Wallet Lifecycle', () => {
        it('Should execute complete flow: factory → create → fund → execute → verify', async () => {
            // Setup P256 verifier for this test
            await setupP256Verifier()

            const connection = await connectWithFork()
            const [deployer, recipient] = await connection.viem.getWalletClients()
            const publicClient = await connection.viem.getPublicClient()
            const chainId = await publicClient.getChainId()

            // 1. Deploy Factory
            const factory = await connection.viem.deployContract(contractNames!.factory, [], {
                client: { wallet: deployer },
            })

            console.log('    ✓ Factory deployed:', factory.address)

            // 2. Generate keypair and compute wallet address
            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('integration-test-user@example.com'))

            const walletAddress = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            console.log('    ✓ Computed wallet address:', walletAddress)

            // 3. Create wallet via factory
            const createTxHash = await factory.write.createWallet([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            await publicClient.waitForTransactionReceipt({ hash: createTxHash })

            console.log('    ✓ Wallet created at:', walletAddress)

            // 4. Get wallet instance
            const wallet = await connection.viem.getContractAt(contractNames!.wallet, walletAddress)

            // 5. Verify wallet state
            const storedX = await wallet.read.publicKeyX()
            const storedY = await wallet.read.publicKeyY()
            const nonce = await wallet.read.nonce()

            assert.equal(storedX, keypair.publicKeyX, 'Public key X matches')
            assert.equal(storedY, keypair.publicKeyY, 'Public key Y matches')
            assert.equal(nonce, 0n, 'Nonce initialized to 0')

            console.log('    ✓ Wallet state verified')

            // 6. Fund wallet
            const balanceBeforeFunding = await publicClient.getBalance({ address: walletAddress })

            const fundingAmount = parseEther('10.0')
            await deployer.sendTransaction({
                to: walletAddress,
                value: fundingAmount,
            })

            const balanceAfterFunding = await publicClient.getBalance({ address: walletAddress })

            // Check balance difference (strict equality - immune to fork artifacts)
            const fundingDiff = balanceAfterFunding - balanceBeforeFunding

            assert.equal(
                fundingDiff,
                fundingAmount,
                `Wallet should receive exactly ${formatEther(fundingAmount)} ETH`,
            )

            console.log('    ✓ Wallet funded with', formatEther(fundingAmount), 'ETH')

            // 7. Execute transaction from wallet
            const currentNonce = await wallet.read.nonce()
            const deadline = getDeadline()
            const value = parseEther('5.0')

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: recipient.account.address,
                value,
                data: '0x',
                gasLimit: 0n,
                deadline,
                nonce: currentNonce,
            })

            const assertion = await createWebAuthnAssertion({
                rpId,
                challenge: messageHash,
                privateKey: keypair.privateKey,
            })

            const webAuthnSignature = encodeWebAuthnAuth(assertion)

            const recipientBalanceBefore = await publicClient.getBalance({
                address: recipient.account.address,
            })

            await wallet.write.execute([
                recipient.account.address,
                value,
                '0x',
                0n,
                deadline,
                webAuthnSignature,
            ])

            const recipientBalanceAfter = await publicClient.getBalance({
                address: recipient.account.address,
            })

            assert.equal(
                recipientBalanceAfter - recipientBalanceBefore,
                value,
                'Transaction executed successfully',
            )

            console.log('    ✓ Transaction executed: 5.0 ETH transferred')

            // 8. Verify final state
            const finalNonce = await wallet.read.nonce()
            const finalBalance = await publicClient.getBalance({ address: walletAddress })

            assert.equal(finalNonce, 1n, 'Nonce incremented')

            // Check balance difference (strict equality)
            const balanceDecrease = balanceAfterFunding - finalBalance

            assert.equal(
                balanceDecrease,
                value,
                `Wallet should have sent exactly ${formatEther(value)} ETH`,
            )

            console.log('    ✓ Final state verified - Complete lifecycle successful!')
        })

        it('Should handle multiple sequential transactions with proper nonce management', async () => {
            await setupP256Verifier()

            const connection = await connectWithFork()
            const [deployer, recipient] = await connection.viem.getWalletClients()
            const publicClient = await connection.viem.getPublicClient()
            const chainId = await publicClient.getChainId()

            // Setup
            const factory = await connection.viem.deployContract(contractNames!.factory, [], {
                client: { wallet: deployer },
            })

            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('multi-tx-test'))

            await factory.write.createWallet([keypair.publicKeyX, keypair.publicKeyY, salt])

            const walletAddress = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const wallet = await connection.viem.getContractAt(contractNames!.wallet, walletAddress)

            const fundingAmount = parseEther('20.0')
            // Fund with 20 ETH
            await deployer.sendTransaction({
                to: walletAddress,
                value: fundingAmount,
            })

            const balanceAfterFunding = await publicClient.getBalance({ address: walletAddress })

            // Execute 10 transactions
            const numTransactions = 10
            const amountPerTx = parseEther('1.0')

            for (let i = 0; i < numTransactions; i++) {
                const currentNonce = await wallet.read.nonce()
                const deadline = getDeadline()

                const messageHash = createExecuteMessageHash({
                    chainId,
                    walletAddress: wallet.address,
                    to: recipient.account.address,
                    value: amountPerTx,
                    data: '0x',
                    gasLimit: 0n,
                    deadline,
                    nonce: currentNonce,
                })

                const assertion = await createWebAuthnAssertion({
                    rpId,
                    challenge: messageHash,
                    privateKey: keypair.privateKey,
                    signCount: i + 1,
                })

                const webAuthnSignature = encodeWebAuthnAuth(assertion)

                await wallet.write.execute([
                    recipient.account.address,
                    amountPerTx,
                    '0x',
                    0n,
                    deadline,
                    webAuthnSignature,
                ])

                // Verify nonce incremented correctly
                const newNonce = await wallet.read.nonce()
                assert.equal(newNonce, BigInt(i + 1), `Nonce should be ${i + 1}`)
            }

            console.log(`    ✓ Successfully executed ${numTransactions} sequential transactions`)

            // Verify final balance by checking total sent
            const finalBalance = await publicClient.getBalance({ address: walletAddress })

            const balanceDecrease = balanceAfterFunding - finalBalance
            const expectedDecrease = amountPerTx * BigInt(numTransactions)

            assert.equal(
                balanceDecrease,
                expectedDecrease,
                `Wallet should have sent exactly ${formatEther(expectedDecrease)} ETH (${numTransactions} × ${formatEther(amountPerTx)})`,
            )
        })
    })

    describe('Multiple Wallets Operating Simultaneously', () => {
        it('Should handle multiple independent wallets', async () => {
            await setupP256Verifier()

            const connection = await connectWithFork()
            const [deployer, recipient] = await connection.viem.getWalletClients()
            const publicClient = await connection.viem.getPublicClient()
            const chainId = await publicClient.getChainId()

            // Deploy factory
            const factory = await connection.viem.deployContract(contractNames!.factory, [], {
                client: { wallet: deployer },
            })

            // Create 3 wallets
            const wallets: Array<{ wallet: any; keypair: any }> = []

            for (let i = 0; i < 3; i++) {
                const keypair = await generateP256Keypair()
                const salt = keccak256(toBytes(`user${i}@example.com`))

                await factory.write.createWallet([keypair.publicKeyX, keypair.publicKeyY, salt])

                const walletAddress = await factory.read.computeAddress([
                    keypair.publicKeyX,
                    keypair.publicKeyY,
                    salt,
                ])

                const wallet = await connection.viem.getContractAt(
                    contractNames!.wallet,
                    walletAddress,
                )

                // Fund each wallet
                await deployer.sendTransaction({
                    to: walletAddress,
                    value: parseEther('10.0'),
                })

                wallets.push({ wallet, keypair })

                console.log(`    ✓ Wallet ${i + 1} created and funded`)
            }

            // Execute transactions from each wallet
            for (let i = 0; i < wallets.length; i++) {
                const { wallet, keypair } = wallets[i]

                const nonce = await wallet.read.nonce()
                const deadline = getDeadline()
                const value = parseEther('0.5')

                const messageHash = createExecuteMessageHash({
                    chainId,
                    walletAddress: wallet.address,
                    to: recipient.account.address,
                    value,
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

                await wallet.write.execute([
                    recipient.account.address,
                    value,
                    '0x',
                    0n,
                    deadline,
                    encodeWebAuthnAuth(assertion),
                ])

                console.log(`    ✓ Wallet ${i + 1} sent 0.5 ETH`)
            }

            // Verify all wallets are independent
            for (let i = 0; i < wallets.length; i++) {
                const { wallet } = wallets[i]
                const nonce = await wallet.read.nonce()
                assert.equal(nonce, 1n, `Wallet ${i + 1} should have nonce 1`)
            }

            console.log('    ✓ All wallets operating independently!')
        })
    })

    describe('Gas Benchmarking', () => {
        it('Should measure gas costs for key operations', async () => {
            await setupP256Verifier()

            const connection = await connectWithFork()
            const [deployer, recipient] = await connection.viem.getWalletClients()
            const publicClient = await connection.viem.getPublicClient()
            const chainId = await publicClient.getChainId()

            console.log('\n    📊 Gas Cost Measurements:')
            console.log('    ' + '─'.repeat(50))

            // 1. Factory deployment - Note: Hardhat V3 viem deployContract doesn't expose deployment tx hash
            // So we'll skip factory deployment gas measurement
            const factory = await connection.viem.deployContract(contractNames!.factory, [], {
                client: { wallet: deployer },
            })

            // 2. Wallet creation
            const keypair = await generateP256Keypair()
            const salt = keccak256(toBytes('gas-test'))

            const createTxHash = await factory.write.createWallet([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const createReceipt = await publicClient.waitForTransactionReceipt({
                hash: createTxHash,
            })

            console.log(`    Wallet Creation:           ${createReceipt.gasUsed.toString()} gas`)

            // 3. Wallet ETH reception
            const walletAddress = await factory.read.computeAddress([
                keypair.publicKeyX,
                keypair.publicKeyY,
                salt,
            ])

            const fundTxHash = await deployer.sendTransaction({
                to: walletAddress,
                value: parseEther('10.0'),
            })

            const fundReceipt = await publicClient.waitForTransactionReceipt({
                hash: fundTxHash,
            })

            console.log(`    ETH Transfer to Wallet:    ${fundReceipt.gasUsed.toString()} gas`)

            // 4. Transaction execution with WebAuthn signature
            const wallet = await connection.viem.getContractAt(contractNames!.wallet, walletAddress)

            const nonce = await wallet.read.nonce()
            const deadline = getDeadline()
            const value = parseEther('1.0')

            const messageHash = createExecuteMessageHash({
                chainId,
                walletAddress: wallet.address,
                to: recipient.account.address,
                value,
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

            const executeTxHash = await wallet.write.execute([
                recipient.account.address,
                value,
                '0x',
                0n,
                deadline,
                webAuthnSignature,
            ])

            const executeReceipt = await publicClient.waitForTransactionReceipt({
                hash: executeTxHash,
            })

            console.log(`    Execute (WebAuthn sig):    ${executeReceipt.gasUsed.toString()} gas`)

            console.log('    ' + '─'.repeat(50))
            console.log('    💡 Note: Gas costs will be ~98% lower on chains with')
            console.log('       RIP-7212 precompile (Polygon, Optimism, etc.)')
            console.log()
        })
    })
})

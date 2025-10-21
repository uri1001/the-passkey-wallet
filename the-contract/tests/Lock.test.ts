/**
 * Lock Contract Tests - Hardhat V3 + Viem (OPTIMIZED)
 *
 * This test suite demonstrates the OPTIMIZED Hardhat V3 pattern:
 * - Creates network connection ONCE at describe block level (CRITICAL!)
 * - Reuses connection across all tests for maximum performance
 * - Uses viem for Ethereum interactions (type-safe, modern)
 * - Uses loadFixture for test isolation and performance
 * - Uses network helpers for time manipulation
 * - Uses node:assert/strict for assertions
 *
 * KEY PERFORMANCE FIX:
 * The slow test issue was caused by creating `await connectWithFork()`
 * in EVERY test. The fix is to create it ONCE in the describe block.
 *
 * Hardhat V3 Features Used:
 * - connection.networkHelpers.loadFixture - Efficient test setup with snapshots
 * - connection.viem - Viem integration for contract interactions
 * - connection.networkHelpers - Testing utilities (time manipulation, etc.)
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress, parseGwei } from 'viem'

import { connectWithFork } from './utils/fork-helper.js'

describe('Lock', async function () {
    // CRITICAL OPTIMIZATION: Create connection ONCE, reuse across all tests
    const connection = await connectWithFork()
    const { viem, networkHelpers } = connection
    const publicClient = await viem.getPublicClient()

    /**
     * Test fixture for deploying a Lock contract with 1-year lock period.
     * Uses loadFixture for efficient test isolation via blockchain snapshots.
     *
     * @returns Contract instances, test accounts, and helper utilities
     */
    const deployOneYearLockFixture = async () => {
        // Constants
        const ONE_YEAR_IN_SECS = 365 * 24 * 60 * 60
        const lockedAmount = parseGwei('1') // 1 Gwei in wei

        // Get current block timestamp using network helpers
        const latestTime = await networkHelpers.time.latest()
        const unlockTime = BigInt(latestTime + ONE_YEAR_IN_SECS)

        // Get wallet clients (signers) from the connection
        // First account is typically the deployer/owner
        const [owner, otherAccount] = await viem.getWalletClients()

        // Deploy Lock contract with viem
        // Hardhat V3 + Viem provides type-safe contract interactions
        const lock = await viem.deployContract('Lock', [unlockTime], {
            value: lockedAmount,
        })

        return {
            lock,
            unlockTime,
            lockedAmount,
            owner,
            otherAccount,
        }
    }

    describe('Deployment', function () {
        it('Should set the right unlockTime', async function () {
            const { lock, unlockTime } = await networkHelpers.loadFixture(deployOneYearLockFixture)

            // Viem provides type-safe contract reads with lock.read
            const contractUnlockTime = await lock.read.unlockTime()

            assert.equal(
                contractUnlockTime,
                unlockTime,
                'Contract unlock time should match the constructor parameter',
            )
        })

        it('Should set the right owner', async function () {
            const { lock, owner } = await networkHelpers.loadFixture(deployOneYearLockFixture)

            // Read the owner from the contract
            const contractOwner = await lock.read.owner()

            // getAddress ensures checksum format for address comparison
            const expectedOwner = getAddress(owner.account.address)

            assert.equal(contractOwner, expectedOwner, 'Contract owner should be the deployer')
        })

        it('Should receive and store the funds to lock', async function () {
            const { lock, lockedAmount } = await networkHelpers.loadFixture(deployOneYearLockFixture)

            // Note: In deployOneYearLockFixture, we deploy with value: lockedAmount
            // So the contract should receive exactly lockedAmount

            // Check contract balance
            const contractBalanceAfter = await publicClient.getBalance({
                address: lock.address,
            })

            // The fixture deploys with { value: lockedAmount }, but the address might have pre-existing balance on fork
            // We can't measure difference since it's deployed in the fixture
            // So we check that balance is AT LEAST the locked amount (strict >=)
            assert.ok(
                contractBalanceAfter >= lockedAmount,
                `Contract balance ${contractBalanceAfter} should be at least ${lockedAmount} (the locked amount)`,
            )
        })

        it('Should fail if the unlockTime is not in the future', async function () {
            const latestTime = await networkHelpers.time.latest()

            // Attempt to deploy with a past/current timestamp should fail
            await assert.rejects(
                async () => {
                    await viem.deployContract('Lock', [BigInt(latestTime)], {
                        value: 1n,
                    })
                },
                /Unlock time should be in the future/,
                'Deployment should revert when unlock time is not in the future',
            )
        })
    })

    describe('Withdrawals', function () {
        describe('Validations', function () {
            it('Should revert with the right error if called too soon', async function () {
                const { lock } = await networkHelpers.loadFixture(deployOneYearLockFixture)

                // Attempt to withdraw before unlock time
                await assert.rejects(
                    async () => {
                        await lock.write.withdraw()
                    },
                    /You can't withdraw yet/,
                    'Withdrawal should fail when called before unlock time',
                )
            })

            it('Should revert with the right error if called from another account', async function () {
                const { lock, unlockTime, otherAccount } =
                    await networkHelpers.loadFixture(deployOneYearLockFixture)

                // Fast-forward time to unlock period
                await networkHelpers.time.increaseTo(unlockTime)

                // Get contract instance with different signer
                const lockAsOtherAccount = await viem.getContractAt('Lock', lock.address, {
                    client: { wallet: otherAccount },
                })

                // Attempt to withdraw from non-owner account should fail
                await assert.rejects(
                    async () => {
                        await lockAsOtherAccount.write.withdraw()
                    },
                    /You aren't the owner/,
                    'Withdrawal should fail when called by non-owner',
                )
            })

            it("Shouldn't fail if the unlockTime has arrived and the owner calls it", async function () {
                const { lock, unlockTime } =
                    await networkHelpers.loadFixture(deployOneYearLockFixture)

                // Fast-forward time to unlock period
                await networkHelpers.time.increaseTo(unlockTime)

                // Perform withdrawal - should succeed
                const txHash = await lock.write.withdraw()

                // Verify transaction was successful by checking it has a hash
                assert.ok(txHash, 'Withdrawal transaction should return a transaction hash')
                assert.match(
                    txHash,
                    /^0x[0-9a-fA-F]{64}$/,
                    'Transaction hash should be a valid hex string',
                )
            })
        })

        describe('Events', function () {
            it('Should emit an event on withdrawals', async function () {
                const { lock, unlockTime } =
                    await networkHelpers.loadFixture(deployOneYearLockFixture)

                // Get contract balance before withdrawal (might be more than lockedAmount on forks)
                const contractBalanceBefore = await publicClient.getBalance({
                    address: lock.address,
                })

                // Fast-forward time to unlock period
                await networkHelpers.time.increaseTo(unlockTime)

                // Execute withdrawal transaction
                const txHash = await lock.write.withdraw()

                // Wait for transaction to be mined
                const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

                // Verify transaction was successful
                assert.equal(receipt.status, 'success', 'Transaction should succeed')

                // Get events emitted by the contract
                const withdrawalEvents = await lock.getEvents.Withdrawal()

                // Verify event was emitted with correct data
                assert.equal(withdrawalEvents.length, 1, 'Should emit exactly one Withdrawal event')

                const eventAmount = withdrawalEvents[0].args.amount!

                // The event should emit the ACTUAL balance withdrawn (which equals contract balance before withdrawal)
                assert.equal(
                    eventAmount,
                    contractBalanceBefore,
                    'Event should emit the actual withdrawn amount (contract balance)',
                )

                // Additional validation: verify the amount matches contract balance
                assert.ok(withdrawalEvents[0].args.when, 'Withdrawal event should include timestamp')
            })
        })

        describe('Transfers', function () {
            it('Should transfer the funds to the owner', async function () {
                const { lock, unlockTime, owner } =
                    await networkHelpers.loadFixture(deployOneYearLockFixture)

                // Get contract balance before withdrawal (might include pre-existing balance on fork)
                const contractBalance = await publicClient.getBalance({ address: lock.address })

                // Get owner's balance before withdrawal
                const ownerBalanceBefore = await publicClient.getBalance({
                    address: owner.account.address,
                })

                // Fast-forward time and withdraw
                await networkHelpers.time.increaseTo(unlockTime)
                const txHash = await lock.write.withdraw()

                // Wait for transaction receipt to calculate gas costs
                const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

                // Get owner's balance after withdrawal
                const ownerBalanceAfter = await publicClient.getBalance({
                    address: owner.account.address,
                })

                // Calculate actual balance change
                const balanceIncrease = ownerBalanceAfter - ownerBalanceBefore

                // Calculate expected balance change (contract balance - gas used)
                const gasUsed = receipt.gasUsed * receipt.effectiveGasPrice
                const expectedIncrease = contractBalance - gasUsed

                // Strict equality: balance increase should exactly equal contract balance minus gas
                assert.equal(
                    balanceIncrease,
                    expectedIncrease,
                    'Owner balance increase should exactly equal contract balance minus gas costs',
                )
            })
        })
    })
})

/**
 * ERC20Token Contract Tests - Hardhat V3 + Viem
 *
 * Test suite for ERC20Token with OpenZeppelin extensions:
 * - ERC20: Base fungible token functionality
 * - ERC20Burnable: Token burning capability
 * - ERC20Pausable: Pausable transfers
 * - ERC20Permit: Gasless approvals via EIP-2612
 * - ERC20FlashMint: Flash loan functionality via EIP-3156
 * - Ownable: Contract ownership management
 *
 * Hardhat V3 Features Demonstrated:
 * - Viem-based contract interactions (type-safe)
 * - Multiple account management with wallet clients
 * - Hardhat Ignition for deployment testing
 * - Fixture pattern for test isolation
 * - BigInt handling for token amounts
 * - parseUnits/formatUnits for decimal handling
 *
 * @see {@link https://docs.openzeppelin.com/contracts/5.x/erc20|OpenZeppelin ERC20}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatUnits, getAddress, parseEther, parseUnits } from 'viem'

import ERC20TokenModule from '../../ignition/modules/tokens/ERC20Token.js'
import { connectWithFork } from '../utils/fork-helper.js'

describe('ERC20Token', () => {
    /**
     * Test fixture for deploying ERC20Token contract.
     *
     * Setup:
     * - Deploys contract with owner account
     * - Sets 18 decimals (standard for ERC20)
     * - Returns contract instance and test accounts
     *
     * @returns Contract instances, test accounts, and connection
     */
    const deployTokenFixture = async () => {
        // Hardhat V3: Explicit network connection with optional forking
        const connection = await connectWithFork()

        // Get test accounts
        const [owner, user, otherUser] = await connection.viem.getWalletClients()

        // Deploy contract with owner
        // Owner is automatically set in constructor
        const erc20 = await connection.viem.deployContract('ERC20Token', ['Token', 'T', 18], {
            client: { wallet: owner },
        })

        return { erc20, owner, user, otherUser, connection }
    }

    describe('Deployment', () => {
        it('Should set the correct name, symbol, and decimals', async () => {
            // Hardhat V3 + Ignition: Declarative deployment testing
            const connection = await connectWithFork()
            const { erc20 } = await connection.ignition.deploy(ERC20TokenModule)

            // Verify token metadata
            const name = await erc20.read.name()
            const symbol = await erc20.read.symbol()
            const decimals = await erc20.read.decimals()

            assert.equal(name, 'Token', 'Token name should be "Token"')
            assert.equal(symbol, 'T', 'Token symbol should be "T"')
            assert.equal(decimals, 18, 'Token decimals should be 18')
        })

        it('Should start with zero total supply', async () => {
            const { erc20 } = await deployTokenFixture()

            const totalSupply = await erc20.read.totalSupply()

            assert.equal(totalSupply, 0n, 'Initial total supply should be 0')
        })

        it('Should not be paused on deployment', async () => {
            const { erc20 } = await deployTokenFixture()

            const paused = await erc20.read.paused()

            assert.equal(paused, false, 'Contract should not be paused on deployment')
        })

        it('Should set the deployer as owner', async () => {
            const { erc20, owner } = await deployTokenFixture()

            const contractOwner = await erc20.read.owner()

            assert.equal(
                getAddress(contractOwner),
                getAddress(owner.account.address),
                'Deployer should be the owner',
            )
        })
    })

    describe('Minting', () => {
        it('Should allow anyone to mint tokens', async () => {
            // Note: The mint function has no access control,
            // so anyone can mint tokens. This is intentional in this contract.
            const { erc20, owner } = await deployTokenFixture()

            const decimals = await erc20.read.decimals()
            const mintAmount = parseUnits('100', decimals)

            // Get initial supply
            const totalSupplyBefore = await erc20.read.totalSupply()

            // Mint 100 tokens to the owner
            const txHash = await erc20.write.mint([owner.account.address, mintAmount])
            assert.ok(txHash, 'Mint should return transaction hash')

            // Verify balance increased
            const balance = await erc20.read.balanceOf([owner.account.address])
            assert.equal(balance, mintAmount, 'Balance should equal minted amount')

            // Verify total supply increased
            const totalSupplyAfter = await erc20.read.totalSupply()
            assert.equal(
                totalSupplyAfter,
                totalSupplyBefore + mintAmount,
                'Total supply should increase by minted amount',
            )
        })

        it('Should allow anyone to mint tokens (including non-owners)', async () => {
            const { erc20, user, connection } = await deployTokenFixture()

            // Connect to contract as non-owner user
            const erc20AsUser = await connection.viem.getContractAt('ERC20Token', erc20.address, {
                client: { wallet: user },
            })

            const decimals = await erc20AsUser.read.decimals()
            const mintAmount = parseUnits('100', decimals)

            // Mint tokens as user (no access control on mint function)
            await erc20AsUser.write.mint([user.account.address, mintAmount])

            // Verify the mint succeeded
            const balance = await erc20AsUser.read.balanceOf([user.account.address])
            assert.equal(balance, mintAmount, 'Non-owner should be able to mint tokens')
        })

        it('Should mint correct amounts with different decimals', async () => {
            const connection = await connectWithFork()
            const [owner] = await connection.viem.getWalletClients()

            // Deploy token with 6 decimals (like USDC)
            const erc20_6decimals = await connection.viem.deployContract(
                'ERC20Token',
                ['USDC Mock', 'USDC', 6],
                { client: { wallet: owner } },
            )

            const mintAmount = parseUnits('1000', 6) // 1000 tokens with 6 decimals

            await erc20_6decimals.write.mint([owner.account.address, mintAmount])

            const balance = await erc20_6decimals.read.balanceOf([owner.account.address])
            assert.equal(balance, mintAmount, 'Should mint correct amount with 6 decimals')

            // Format the balance for display
            const formattedBalance = formatUnits(balance, 6)
            assert.equal(formattedBalance, '1000', 'Formatted balance should be 1000')
        })
    })

    describe('Transfers', () => {
        it('Should allow transfers between accounts', async () => {
            const { erc20, owner, user } = await deployTokenFixture()

            const mintAmount = parseEther('100')
            const transferAmount = parseEther('50')

            // Mint tokens to owner
            await erc20.write.mint([owner.account.address, mintAmount])

            // Get initial balances
            const ownerBalanceBefore = await erc20.read.balanceOf([owner.account.address])
            const userBalanceBefore = await erc20.read.balanceOf([user.account.address])

            // Transfer from owner to user
            const txHash = await erc20.write.transfer([user.account.address, transferAmount])
            assert.ok(txHash, 'Transfer should return transaction hash')

            // Verify balance changes
            const ownerBalanceAfter = await erc20.read.balanceOf([owner.account.address])
            const userBalanceAfter = await erc20.read.balanceOf([user.account.address])

            assert.equal(
                ownerBalanceAfter,
                ownerBalanceBefore - transferAmount,
                'Sender balance should decrease',
            )
            assert.equal(
                userBalanceAfter,
                userBalanceBefore + transferAmount,
                'Recipient balance should increase',
            )
        })

        it('Should fail when transferring more than balance', async () => {
            const { erc20, owner, user } = await deployTokenFixture()

            const mintAmount = parseEther('100')
            const transferAmount = parseEther('150') // More than minted

            // Mint tokens to owner
            await erc20.write.mint([owner.account.address, mintAmount])

            // Attempt to transfer more than balance - should fail
            await assert.rejects(
                async () => {
                    await erc20.write.transfer([user.account.address, transferAmount])
                },
                /ERC20InsufficientBalance/,
                'Should revert when transferring more than balance',
            )
        })

        it('Should update total supply correctly after multiple transfers', async () => {
            const { erc20, owner, user, otherUser } = await deployTokenFixture()

            const mintAmount = parseEther('1000')

            // Mint tokens
            await erc20.write.mint([owner.account.address, mintAmount])

            const totalSupply = await erc20.read.totalSupply()

            // Multiple transfers
            await erc20.write.transfer([user.account.address, parseEther('300')])
            await erc20.write.transfer([otherUser.account.address, parseEther('200')])

            // Total supply should remain unchanged after transfers
            const totalSupplyAfter = await erc20.read.totalSupply()
            assert.equal(
                totalSupplyAfter,
                totalSupply,
                'Total supply should not change after transfers',
            )
        })
    })

    describe('Approvals', () => {
        it('Should allow token holders to approve spenders', async () => {
            const { erc20, owner, user } = await deployTokenFixture()

            const approvalAmount = parseEther('100')

            // Approve user to spend owner's tokens
            const txHash = await erc20.write.approve([user.account.address, approvalAmount])
            assert.ok(txHash, 'Approval should return transaction hash')

            // Verify allowance was set
            const allowance = await erc20.read.allowance([
                owner.account.address,
                user.account.address,
            ])
            assert.equal(allowance, approvalAmount, 'Allowance should match approved amount')
        })

        it('Should allow approved spender to transferFrom', async () => {
            const { erc20, owner, user, otherUser, connection } = await deployTokenFixture()

            const mintAmount = parseEther('1000')
            const approvalAmount = parseEther('300')
            const transferAmount = parseEther('150')

            // Mint tokens to owner
            await erc20.write.mint([owner.account.address, mintAmount])

            // Owner approves user to spend tokens
            await erc20.write.approve([user.account.address, approvalAmount])

            // Connect as approved user
            const erc20AsUser = await connection.viem.getContractAt('ERC20Token', erc20.address, {
                client: { wallet: user },
            })

            // User transfers tokens from owner to otherUser
            await erc20AsUser.write.transferFrom([
                owner.account.address,
                otherUser.account.address,
                transferAmount,
            ])

            // Verify transfer succeeded
            const otherUserBalance = await erc20.read.balanceOf([otherUser.account.address])
            assert.equal(otherUserBalance, transferAmount, 'Transfer from should succeed')

            // Verify allowance decreased
            const remainingAllowance = await erc20.read.allowance([
                owner.account.address,
                user.account.address,
            ])
            assert.equal(
                remainingAllowance,
                approvalAmount - transferAmount,
                'Allowance should decrease after transferFrom',
            )
        })
    })

    describe('Burnable', () => {
        it('Should allow token holders to burn their tokens', async () => {
            const { erc20, owner } = await deployTokenFixture()

            const mintAmount = parseEther('1000')
            const burnAmount = parseEther('300')

            // Mint tokens
            await erc20.write.mint([owner.account.address, mintAmount])

            const balanceBefore = await erc20.read.balanceOf([owner.account.address])
            const totalSupplyBefore = await erc20.read.totalSupply()

            // Burn tokens
            const txHash = await erc20.write.burn([burnAmount])
            assert.ok(txHash, 'Burn should return transaction hash')

            // Verify balance decreased
            const balanceAfter = await erc20.read.balanceOf([owner.account.address])
            assert.equal(
                balanceAfter,
                balanceBefore - burnAmount,
                'Balance should decrease after burn',
            )

            // Verify total supply decreased
            const totalSupplyAfter = await erc20.read.totalSupply()
            assert.equal(
                totalSupplyAfter,
                totalSupplyBefore - burnAmount,
                'Total supply should decrease after burn',
            )
        })

        it('Should allow burning tokens from approved allowance', async () => {
            const { erc20, owner, user, connection } = await deployTokenFixture()

            const mintAmount = parseEther('1000')
            const approvalAmount = parseEther('500')
            const burnAmount = parseEther('200')

            // Mint and approve
            await erc20.write.mint([owner.account.address, mintAmount])
            await erc20.write.approve([user.account.address, approvalAmount])

            // Connect as approved user
            const erc20AsUser = await connection.viem.getContractAt('ERC20Token', erc20.address, {
                client: { wallet: user },
            })

            // Burn tokens from owner's balance
            await erc20AsUser.write.burnFrom([owner.account.address, burnAmount])

            // Verify burn succeeded
            const ownerBalance = await erc20.read.balanceOf([owner.account.address])
            assert.equal(
                ownerBalance,
                mintAmount - burnAmount,
                'Owner balance should decrease after burnFrom',
            )

            // Verify allowance decreased
            const remainingAllowance = await erc20.read.allowance([
                owner.account.address,
                user.account.address,
            ])
            assert.equal(
                remainingAllowance,
                approvalAmount - burnAmount,
                'Allowance should decrease after burnFrom',
            )
        })
    })

    describe('Pausable', () => {
        it('Should allow the owner to pause and unpause transfers', async () => {
            const { erc20, owner, user } = await deployTokenFixture()

            const decimals = await erc20.read.decimals()
            const amount = parseUnits('100', decimals)

            // Mint tokens to owner
            await erc20.write.mint([owner.account.address, amount])

            // Pause contract
            const pauseTxHash = await erc20.write.pause()
            assert.ok(pauseTxHash, 'Pause should return transaction hash')

            // Verify paused state
            const isPaused = await erc20.read.paused()
            assert.equal(isPaused, true, 'Contract should be paused')

            // Attempt transfer while paused - should fail
            await assert.rejects(
                async () => {
                    await erc20.write.transfer([user.account.address, amount])
                },
                /EnforcedPause/,
                'Transfers should revert when paused',
            )

            // Unpause contract
            const unpauseTxHash = await erc20.write.unpause()
            assert.ok(unpauseTxHash, 'Unpause should return transaction hash')

            // Verify unpaused state
            const isStillPaused = await erc20.read.paused()
            assert.equal(isStillPaused, false, 'Contract should be unpaused')

            // Transfer should succeed after unpausing
            const txHash = await erc20.write.transfer([user.account.address, amount])
            assert.ok(txHash, 'Transfer should succeed after unpausing')

            const userBalance = await erc20.read.balanceOf([user.account.address])
            assert.equal(userBalance, amount, 'Transfer should complete after unpause')
        })

        it('Should prevent minting when paused', async () => {
            const { erc20, owner } = await deployTokenFixture()

            // Pause contract
            await erc20.write.pause()

            // Attempt to mint while paused - should fail
            await assert.rejects(
                async () => {
                    await erc20.write.mint([owner.account.address, parseEther('100')])
                },
                /EnforcedPause/,
                'Minting should revert when paused',
            )
        })

        it('Should prevent non-owners from pausing or unpausing', async () => {
            const { erc20, user, connection } = await deployTokenFixture()

            // Connect to contract as non-owner user
            const erc20AsUser = await connection.viem.getContractAt('ERC20Token', erc20.address, {
                client: { wallet: user },
            })

            // Attempt to pause as non-owner - should fail
            await assert.rejects(
                async () => {
                    await erc20AsUser.write.pause()
                },
                /OwnableUnauthorizedAccount/,
                'Non-owner should not be able to pause',
            )

            // Attempt to unpause as non-owner - should fail
            await assert.rejects(
                async () => {
                    await erc20AsUser.write.unpause()
                },
                /OwnableUnauthorizedAccount/,
                'Non-owner should not be able to unpause',
            )
        })
    })

    describe('Ownership', () => {
        it('Should allow owner to transfer ownership', async () => {
            const { erc20, owner, user } = await deployTokenFixture()

            // Verify initial owner
            const initialOwner = await erc20.read.owner()
            assert.equal(
                getAddress(initialOwner),
                getAddress(owner.account.address),
                'Initial owner should be correct',
            )

            // Transfer ownership
            const txHash = await erc20.write.transferOwnership([user.account.address])
            assert.ok(txHash, 'Transfer ownership should return transaction hash')

            // Verify new owner
            const newOwner = await erc20.read.owner()
            assert.equal(
                getAddress(newOwner),
                getAddress(user.account.address),
                'Ownership should be transferred',
            )
        })

        it('Should restrict owner functions after ownership transfer', async () => {
            const { erc20, user, connection } = await deployTokenFixture()

            // Transfer ownership to user
            await erc20.write.transferOwnership([user.account.address])

            // Original owner should no longer be able to pause
            await assert.rejects(
                async () => {
                    await erc20.write.pause()
                },
                /OwnableUnauthorizedAccount/,
                'Previous owner should not have privileges',
            )

            // Connect as new owner
            const erc20AsNewOwner = await connection.viem.getContractAt(
                'ERC20Token',
                erc20.address,
                {
                    client: { wallet: user },
                },
            )

            // New owner should be able to pause
            await erc20AsNewOwner.write.pause()

            const isPaused = await erc20.read.paused()
            assert.equal(isPaused, true, 'New owner should be able to pause')
        })
    })
})

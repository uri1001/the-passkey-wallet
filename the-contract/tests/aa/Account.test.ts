/**
 * Account Abstraction Tests - Hardhat V3 + Viem
 *
 * Test suite for ERC-4337 Account Abstraction implementation:
 * - SimpleAccount: Minimal smart contract wallet
 * - SimpleAccountFactory: Factory for deploying accounts via CREATE2
 * - EntryPoint: Singleton that handles UserOperations
 * - ERC1967Proxy: UUPS upgradeable proxy pattern
 *
 * ERC-4337 Components:
 * - UserOperation: Pseudo-transaction object with custom validation
 * - EntryPoint: Singleton contract that executes bundles of UserOperations
 * - Account: Smart contract wallet with validation logic
 * - Factory: Deploys accounts deterministically via CREATE2
 * - Bundler: Off-chain service (not tested here) that submits UserOps
 *
 * SimpleAccount Features:
 * - Single owner EOA control
 * - execute(): Call arbitrary contracts
 * - executeBatch(): Call multiple contracts in one operation
 * - Receives ETH and ERC721/ERC1155 tokens
 * - UUPS upgradeable
 * - ERC-4337 compatible validation
 *
 * Hardhat V3 Features Demonstrated:
 * - Complex multi-contract interactions
 * - Account abstraction UserOperation construction
 * - Viem utilities (concat, pad, encodeFunctionData, parseAbiItem)
 * - Gas limit and fee computation
 * - Event-based validation
 * - Factory pattern testing (CREATE2)
 *
 * @see {@link https://eips.ethereum.org/EIPS/eip-4337|EIP-4337: Account Abstraction}
 * @see {@link https://github.com/eth-infinitism/account-abstraction|Account Abstraction Reference}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    concat,
    encodeFunctionData,
    getAddress,
    pad,
    parseAbiItem,
    parseUnits,
    toHex,
    type Hex,
} from 'viem'

import { connectWithFork } from '../utils/fork-helper.js'

/**
 * Sign a UserOperation for SimpleAccount
 *
 * This helper function properly signs a UserOperation by:
 * 1. Getting the userOpHash from EntryPoint (includes chainId and entryPoint address)
 * 2. Signing with owner's wallet using EIP-191 format (Ethereum Signed Message)
 * 3. Returning the signature that SimpleAccount._validateSignature() can verify
 *
 * @param userOp - The UserOperation to sign (can have empty signature initially)
 * @param entryPoint - The EntryPoint contract instance
 * @param ownerWallet - The owner's wallet client that will sign
 * @returns The signature as Hex string
 */
const signUserOp = async (userOp: any, entryPoint: any, ownerWallet: any): Promise<Hex> => {
    // Get the hash from EntryPoint - this is the canonical way to get userOpHash
    const userOpHash = await entryPoint.read.getUserOpHash([userOp])

    // Sign with owner's wallet using EIP-191 format (Ethereum Signed Message)
    // This matches what SimpleAccount._validateSignature() expects
    const signature = await ownerWallet.signMessage({
        message: { raw: userOpHash },
    })

    return signature
}

describe('Account Abstraction - SimpleAccount', () => {
    /**
     * Test fixture for deploying Account Abstraction infrastructure.
     *
     * Setup:
     * 1. Deploy ERC20 token (for testing account operations)
     * 2. Deploy EntryPoint (ERC-4337 singleton)
     * 3. Deploy SimpleAccountFactory
     * 4. Compute smart account address (deterministic via CREATE2)
     * 5. Fund smart account via EntryPoint deposit
     *
     * @returns Contract instances, accounts, and smart account address
     */
    const deployAAFixture = async () => {
        // Hardhat V3: Explicit network connection
        const connection = await connectWithFork()

        // Get test accounts (EOAs)
        const [owner, user, bundler] = await connection.viem.getWalletClients()

        // Deploy ERC20 token for testing smart account operations
        const erc20 = await connection.viem.deployContract('ERC20Token', ['Token', 'T', 18], {
            client: { wallet: owner },
        })

        // Deploy EntryPoint (ERC-4337 singleton)
        const entryPoint = await connection.viem.deployContract('EntryPoint', [], {
            client: { wallet: owner },
        })

        // Deploy SimpleAccountFactory
        const accountFactory = await connection.viem.deployContract(
            'SimpleAccountFactory',
            [entryPoint.address],
            {
                client: { wallet: owner },
            },
        )

        /**
         * Compute Smart Account Address
         * Uses CREATE2 for deterministic address generation
         */
        const salt = 0n
        const smartAccountAddress = await accountFactory.read.getAddress([
            owner.account.address,
            salt,
        ])

        /**
         * Fund Smart Account
         * Deposit ETH into EntryPoint on behalf of smart account
         * This is required for paying gas fees for UserOperations
         */
        const depositAmount = parseUnits('1', 18) // 1 ETH
        const depositTxHash = await entryPoint.write.depositTo([smartAccountAddress], {
            value: depositAmount,
        })

        assert.ok(depositTxHash, 'Deposit should return transaction hash')

        // Verify deposit was successful
        const depositInfo = await entryPoint.read.getDepositInfo([smartAccountAddress])
        assert.ok(
            depositInfo.deposit >= depositAmount,
            'Smart account should have deposit in EntryPoint',
        )

        return {
            connection,
            erc20,
            entryPoint,
            accountFactory,
            smartAccountAddress,
            owner,
            user,
            bundler,
        }
    }

    describe('Infrastructure Deployment', () => {
        it('Should deploy EntryPoint, AccountFactory, and compute account address', async () => {
            const { entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            // Verify EntryPoint deployed
            assert.ok(entryPoint.address, 'EntryPoint should be deployed')
            assert.match(
                entryPoint.address,
                /^0x[0-9a-fA-F]{40}$/,
                'EntryPoint address should be valid',
            )

            // Verify AccountFactory deployed
            assert.ok(accountFactory.address, 'AccountFactory should be deployed')

            // Verify smart account address is deterministic
            const expectedAddress = await accountFactory.read.getAddress([owner.account.address, 0n])
            assert.equal(
                getAddress(smartAccountAddress),
                getAddress(expectedAddress),
                'Smart account address should be deterministic',
            )

            // Verify account implementation is set in factory
            const implementation = await accountFactory.read.accountImplementation()
            assert.ok(implementation, 'Factory should have account implementation set')
        })

        it('Should fund smart account via EntryPoint deposit', async () => {
            const { entryPoint, smartAccountAddress } = await deployAAFixture()

            // Check deposit info
            const depositInfo = await entryPoint.read.getDepositInfo([smartAccountAddress])

            assert.ok(depositInfo.deposit > 0n, 'Smart account should have deposit')
            assert.equal(depositInfo.staked, false, 'Should not be staked by default')
        })
    })

    describe('Account Creation', () => {
        it('Should create smart account via factory', async () => {
            const { connection, accountFactory, owner, smartAccountAddress } =
                await deployAAFixture()

            const publicClient = await connection.viem.getPublicClient()

            // Check account doesn't exist yet
            const codeBefore = await publicClient.getBytecode({ address: smartAccountAddress })
            assert.equal(codeBefore, undefined, 'Account should not exist before creation')

            // Create account via factory
            const createTxHash = await accountFactory.write.createAccount([
                owner.account.address,
                0n,
            ])
            assert.ok(createTxHash, 'Create account should return transaction hash')

            // Verify account was deployed
            const codeAfter = await publicClient.getBytecode({ address: smartAccountAddress })
            assert.ok(codeAfter && codeAfter !== '0x', 'Account should exist after creation')

            // Verify account owner is set correctly
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )

            const accountOwner = await account.read.owner()
            assert.equal(
                getAddress(accountOwner),
                getAddress(owner.account.address),
                'Account owner should be set',
            )
        })

        it('Should return existing account if already deployed', async () => {
            const { accountFactory, owner, smartAccountAddress } = await deployAAFixture()

            // Create account first time
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Create account second time - should return existing
            const createTxHash = await accountFactory.write.createAccount([
                owner.account.address,
                0n,
            ])
            assert.ok(createTxHash, 'Creating existing account should succeed')

            // Verify address is the same
            const returnedAddress = await accountFactory.read.getAddress([owner.account.address, 0n])
            assert.equal(
                getAddress(returnedAddress),
                getAddress(smartAccountAddress),
                'Should return same address',
            )
        })

        it('Should create different accounts with different salts', async () => {
            const { accountFactory, owner } = await deployAAFixture()

            const address1 = await accountFactory.read.getAddress([owner.account.address, 0n])
            const address2 = await accountFactory.read.getAddress([owner.account.address, 1n])
            const address3 = await accountFactory.read.getAddress([owner.account.address, 2n])

            assert.notEqual(address1, address2, 'Different salts should give different addresses')
            assert.notEqual(address2, address3, 'Different salts should give different addresses')
            assert.notEqual(address1, address3, 'Different salts should give different addresses')
        })
    })

    describe('UserOperation Execution', () => {
        it('Should execute UserOperation to mint ERC20 tokens to smart account', async () => {
            const { connection, erc20, entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            const publicClient = await connection.viem.getPublicClient()

            /**
             * Phase 1: Build UserOperation
             */

            // Get nonce from EntryPoint (key = 0 for sequential execution)
            const nonce = await entryPoint.read.getNonce([smartAccountAddress, 0n])

            // Build initCode (creates account if not exists)
            const createAccountCalldata = encodeFunctionData({
                abi: accountFactory.abi,
                functionName: 'createAccount',
                args: [owner.account.address, 0n],
            })
            const initCode = concat([accountFactory.address, createAccountCalldata])

            // Build callData (mint ERC20 to smart account)
            const mintCalldata = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('100', 18)],
            })

            // Wrap mint call in account's execute function
            const executeAbiItem = parseAbiItem(
                'function execute(address dest, uint256 value, bytes calldata funcCallData) external',
            )

            const callData = encodeFunctionData({
                abi: [executeAbiItem],
                functionName: 'execute',
                args: [erc20.address, 0n, mintCalldata],
            })

            // Set gas limits
            const verificationGasLimit = 200_000n
            const callGasLimit = 200_000n
            const accountGasLimits = concat([
                pad(toHex(verificationGasLimit), { size: 16 }),
                pad(toHex(callGasLimit), { size: 16 }),
            ])

            // Set gas fees
            const maxPriorityFeePerGas = 5_000_000_000n // 5 gwei
            const maxFeePerGas = 10_000_000_000n // 10 gwei
            const gasFees = concat([
                pad(toHex(maxPriorityFeePerGas), { size: 16 }),
                pad(toHex(maxFeePerGas), { size: 16 }),
            ])

            // Pre-verification gas (covers calldata costs)
            const preVerificationGas = 50_000n

            // Construct UserOperation (packed format)
            const userOp = {
                sender: smartAccountAddress,
                nonce,
                initCode,
                callData,
                accountGasLimits,
                preVerificationGas,
                gasFees,
                paymasterAndData: '0x' as Hex, // No paymaster
                signature: '0x' as Hex, // Will be replaced with real signature
            }

            // Sign the UserOperation with owner's private key
            userOp.signature = await signUserOp(userOp, entryPoint, owner)

            /**
             * Phase 2: Execute UserOperation via EntryPoint
             */

            // Execute via handleOps (bundler would call this)
            // beneficiary receives any excess fees
            const handleOpsTxHash = await entryPoint.write.handleOps([
                [userOp],
                owner.account.address,
            ])

            assert.ok(handleOpsTxHash, 'handleOps should return transaction hash')

            // Wait for transaction receipt
            const receipt = await publicClient.waitForTransactionReceipt({ hash: handleOpsTxHash })
            assert.equal(receipt.status, 'success', 'UserOperation should execute successfully')

            /**
             * Phase 3: Validate Results
             */

            // Verify smart account was created
            const accountCode = await publicClient.getBytecode({ address: smartAccountAddress })
            assert.ok(accountCode && accountCode !== '0x', 'Smart account should be deployed')

            // Verify ERC20 tokens were minted to smart account
            const balance = await erc20.read.balanceOf([smartAccountAddress])
            assert.equal(balance, parseUnits('100', 18), 'Smart account should have 100 tokens')

            // Verify account owner is set
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )
            const accountOwner = await account.read.owner()
            assert.equal(
                getAddress(accountOwner),
                getAddress(owner.account.address),
                'Owner should be set',
            )
        })

        it('Should execute UserOperation without initCode if account exists', async () => {
            const { connection, erc20, entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            const publicClient = await connection.viem.getPublicClient()

            // First, create the account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get nonce (should be 0 for first operation)
            const nonce = await entryPoint.read.getNonce([smartAccountAddress, 0n])

            // Build callData (mint more tokens)
            const mintCalldata = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('50', 18)],
            })

            const executeAbiItem = parseAbiItem(
                'function execute(address dest, uint256 value, bytes calldata funcCallData) external',
            )

            const callData = encodeFunctionData({
                abi: [executeAbiItem],
                functionName: 'execute',
                args: [erc20.address, 0n, mintCalldata],
            })

            // Set gas limits
            const verificationGasLimit = 200_000n
            const callGasLimit = 200_000n
            const accountGasLimits = concat([
                pad(toHex(verificationGasLimit), { size: 16 }),
                pad(toHex(callGasLimit), { size: 16 }),
            ])

            // Set gas fees
            const maxPriorityFeePerGas = 5_000_000_000n
            const maxFeePerGas = 10_000_000_000n
            const gasFees = concat([
                pad(toHex(maxPriorityFeePerGas), { size: 16 }),
                pad(toHex(maxFeePerGas), { size: 16 }),
            ])

            const preVerificationGas = 50_000n

            // UserOperation with NO initCode (account already exists)
            const userOp = {
                sender: smartAccountAddress,
                nonce,
                initCode: '0x' as Hex, // Empty initCode
                callData,
                accountGasLimits,
                preVerificationGas,
                gasFees,
                paymasterAndData: '0x' as Hex,
                signature: '0x' as Hex,
            }

            // Sign the UserOperation
            userOp.signature = await signUserOp(userOp, entryPoint, owner)

            // Execute UserOperation
            const handleOpsTxHash = await entryPoint.write.handleOps([
                [userOp],
                owner.account.address,
            ])

            // Wait for transaction
            const receipt = await publicClient.waitForTransactionReceipt({ hash: handleOpsTxHash })
            assert.equal(receipt.status, 'success', 'UserOperation should execute successfully')

            // Verify tokens were minted
            const balance = await erc20.read.balanceOf([smartAccountAddress])
            assert.equal(balance, parseUnits('50', 18), 'Smart account should have 50 tokens')
        })
    })

    describe('Direct Account Execution', () => {
        it('Should allow owner to call execute() directly', async () => {
            const { connection, erc20, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get account instance
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )

            // Build mint calldata
            const mintCalldata = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('200', 18)],
            })

            // Execute directly (not via EntryPoint)
            const txHash = await account.write.execute([erc20.address, 0n, mintCalldata])
            assert.ok(txHash, 'Direct execute should return transaction hash')

            // Verify execution succeeded
            const balance = await erc20.read.balanceOf([smartAccountAddress])
            assert.equal(
                balance,
                parseUnits('200', 18),
                'Tokens should be minted via direct execute',
            )
        })

        it('Should prevent non-owner from calling execute()', async () => {
            const { connection, erc20, accountFactory, smartAccountAddress, owner, user } =
                await deployAAFixture()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get account instance as non-owner
            const accountAsUser = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: user },
                },
            )

            // Build mint calldata
            const mintCalldata = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('100', 18)],
            })

            // Attempt to execute as non-owner - should fail
            let didThrow = false
            try {
                await accountAsUser.write.execute([erc20.address, 0n, mintCalldata])
            } catch (error: unknown) {
                didThrow = true
                const errorMessage = (error as Error)?.message || String(error) || ''
                assert.ok(
                    errorMessage.includes('not Owner or EntryPoint') ||
                        errorMessage.includes('only owner'),
                    `Expected owner-related error, got: ${errorMessage}`,
                )
            }
            assert.ok(didThrow, 'Non-owner should not be able to execute')
        })
    })

    describe('Batch Execution', () => {
        it('Should execute multiple operations in a single call', async () => {
            const { connection, erc20, accountFactory, smartAccountAddress, owner, user } =
                await deployAAFixture()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get account instance
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )

            // Build batch operations: mint to smart account and mint to user
            const mintCalldata1 = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('100', 18)],
            })

            const mintCalldata2 = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [user.account.address, parseUnits('50', 18)],
            })

            // Execute batch
            const txHash = await account.write.executeBatch([
                [erc20.address, erc20.address], // destinations
                [], // values (empty = all zero)
                [mintCalldata1, mintCalldata2], // function calls
            ])

            assert.ok(txHash, 'Batch execute should return transaction hash')

            // Verify both operations succeeded
            const smartAccountBalance = await erc20.read.balanceOf([smartAccountAddress])
            const userBalance = await erc20.read.balanceOf([user.account.address])

            assert.equal(
                smartAccountBalance,
                parseUnits('100', 18),
                'Smart account should have tokens',
            )
            assert.equal(userBalance, parseUnits('50', 18), 'User should have tokens')
        })
    })

    describe('EntryPoint Integration', () => {
        it('Should track nonce correctly across UserOperations', async () => {
            const { erc20, entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            // Initial nonce should be 0
            const nonce0 = await entryPoint.read.getNonce([smartAccountAddress, 0n])
            assert.equal(nonce0, 0n, 'Initial nonce should be 0')

            // Build and execute first UserOperation
            const createAccountCalldata = encodeFunctionData({
                abi: accountFactory.abi,
                functionName: 'createAccount',
                args: [owner.account.address, 0n],
            })
            const initCode = concat([accountFactory.address, createAccountCalldata])

            const mintCalldata1 = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('10', 18)],
            })

            const executeAbiItem = parseAbiItem(
                'function execute(address dest, uint256 value, bytes calldata funcCallData) external',
            )

            const callData1 = encodeFunctionData({
                abi: [executeAbiItem],
                functionName: 'execute',
                args: [erc20.address, 0n, mintCalldata1],
            })

            const userOp1 = {
                sender: smartAccountAddress,
                nonce: nonce0,
                initCode,
                callData: callData1,
                accountGasLimits: concat([
                    pad(toHex(200_000n), { size: 16 }),
                    pad(toHex(200_000n), { size: 16 }),
                ]),
                preVerificationGas: 50_000n,
                gasFees: concat([
                    pad(toHex(5_000_000_000n), { size: 16 }),
                    pad(toHex(10_000_000_000n), { size: 16 }),
                ]),
                paymasterAndData: '0x' as Hex,
                signature: '0x' as Hex,
            }

            // Sign first UserOperation
            userOp1.signature = await signUserOp(userOp1, entryPoint, owner)

            await entryPoint.write.handleOps([[userOp1], owner.account.address])

            // Nonce should increment
            const nonce1 = await entryPoint.read.getNonce([smartAccountAddress, 0n])
            assert.equal(nonce1, 1n, 'Nonce should increment to 1')

            // Execute second UserOperation (no initCode needed now)
            const mintCalldata2 = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('20', 18)],
            })

            const callData2 = encodeFunctionData({
                abi: [executeAbiItem],
                functionName: 'execute',
                args: [erc20.address, 0n, mintCalldata2],
            })

            const userOp2 = {
                sender: smartAccountAddress,
                nonce: nonce1,
                initCode: '0x' as Hex, // No initCode
                callData: callData2,
                accountGasLimits: concat([
                    pad(toHex(200_000n), { size: 16 }),
                    pad(toHex(200_000n), { size: 16 }),
                ]),
                preVerificationGas: 50_000n,
                gasFees: concat([
                    pad(toHex(5_000_000_000n), { size: 16 }),
                    pad(toHex(10_000_000_000n), { size: 16 }),
                ]),
                paymasterAndData: '0x' as Hex,
                signature: '0x' as Hex,
            }

            // Sign second UserOperation
            userOp2.signature = await signUserOp(userOp2, entryPoint, owner)

            await entryPoint.write.handleOps([[userOp2], owner.account.address])

            // Verify nonce incremented again
            const nonce2 = await entryPoint.read.getNonce([smartAccountAddress, 0n])
            assert.equal(nonce2, 2n, 'Nonce should increment to 2')

            // Verify total balance is sum of both operations
            const totalBalance = await erc20.read.balanceOf([smartAccountAddress])
            assert.equal(
                totalBalance,
                parseUnits('30', 18),
                'Should have 30 tokens from both operations',
            )
        })
    })

    describe('Deposit Management', () => {
        it('Should allow deposits and withdrawals from EntryPoint', async () => {
            const { connection, entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get initial deposit
            const depositInfoBefore = await entryPoint.read.getDepositInfo([smartAccountAddress])
            const initialDeposit = depositInfoBefore.deposit

            // Add more deposit
            const additionalDeposit = parseUnits('0.5', 18)
            await entryPoint.write.depositTo([smartAccountAddress], {
                value: additionalDeposit,
            })

            // Verify deposit increased
            const depositInfoAfter = await entryPoint.read.getDepositInfo([smartAccountAddress])
            assert.equal(
                depositInfoAfter.deposit,
                initialDeposit + additionalDeposit,
                'Deposit should increase',
            )

            // Get account instance
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )

            // Withdraw deposit (only owner can call this via execute)
            const withdrawAmount = parseUnits('0.2', 18)
            const withdrawCalldata = encodeFunctionData({
                abi: entryPoint.abi,
                functionName: 'withdrawTo',
                args: [owner.account.address, withdrawAmount],
            })

            await account.write.execute([entryPoint.address, 0n, withdrawCalldata])

            // Verify deposit decreased
            const depositInfoFinal = await entryPoint.read.getDepositInfo([smartAccountAddress])
            assert.ok(
                depositInfoFinal.deposit < depositInfoAfter.deposit,
                'Deposit should decrease after withdrawal',
            )
        })
    })

    describe('Gas Efficiency', () => {
        it('Should track gas usage for UserOperation execution', async () => {
            const { connection, erc20, entryPoint, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            const publicClient = await connection.viem.getPublicClient()

            // Get nonce
            const nonce = await entryPoint.read.getNonce([smartAccountAddress, 0n])

            // Build UserOperation (with account creation)
            const createAccountCalldata = encodeFunctionData({
                abi: accountFactory.abi,
                functionName: 'createAccount',
                args: [owner.account.address, 0n],
            })
            const initCode = concat([accountFactory.address, createAccountCalldata])

            const mintCalldata = encodeFunctionData({
                abi: erc20.abi,
                functionName: 'mint',
                args: [smartAccountAddress, parseUnits('1', 18)],
            })

            const executeAbiItem = parseAbiItem(
                'function execute(address dest, uint256 value, bytes calldata funcCallData) external',
            )

            const callData = encodeFunctionData({
                abi: [executeAbiItem],
                functionName: 'execute',
                args: [erc20.address, 0n, mintCalldata],
            })

            const userOp = {
                sender: smartAccountAddress,
                nonce,
                initCode,
                callData,
                accountGasLimits: concat([
                    pad(toHex(200_000n), { size: 16 }),
                    pad(toHex(200_000n), { size: 16 }),
                ]),
                preVerificationGas: 50_000n,
                gasFees: concat([
                    pad(toHex(5_000_000_000n), { size: 16 }),
                    pad(toHex(10_000_000_000n), { size: 16 }),
                ]),
                paymasterAndData: '0x' as Hex,
                signature: '0x' as Hex,
            }

            // Sign the UserOperation
            userOp.signature = await signUserOp(userOp, entryPoint, owner)

            // Execute and get receipt
            const txHash = await entryPoint.write.handleOps([[userOp], owner.account.address])
            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

            // Verify gas was actually used
            assert.ok(receipt.gasUsed > 0n, 'Gas should be consumed')
            assert.ok(receipt.gasUsed < 1_000_000n, 'Gas usage should be reasonable (< 1M gas)')

            // Log gas usage for informational purposes
            console.log(`\n  Gas used: ${receipt.gasUsed}`)
            console.log(`  Effective gas price: ${receipt.effectiveGasPrice}`)
            console.log(`  Total cost: ${receipt.gasUsed * receipt.effectiveGasPrice} wei\n`)
        })
    })

    describe('Account State', () => {
        it('Should receive ETH directly', async () => {
            const { connection, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            const publicClient = await connection.viem.getPublicClient()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Send ETH directly to account
            const sendAmount = parseUnits('0.1', 18)
            const txHash = await owner.sendTransaction({
                to: smartAccountAddress,
                value: sendAmount,
            })

            assert.ok(txHash, 'Send ETH should return transaction hash')

            // Verify account received ETH
            const accountBalance = await publicClient.getBalance({ address: smartAccountAddress })
            assert.ok(accountBalance >= sendAmount, 'Account should receive ETH')
        })

        it('Should maintain owner address correctly', async () => {
            const { connection, accountFactory, smartAccountAddress, owner } =
                await deployAAFixture()

            // Create account
            await accountFactory.write.createAccount([owner.account.address, 0n])

            // Get account instance
            const account = await connection.viem.getContractAt(
                'SimpleAccount',
                smartAccountAddress,
                {
                    client: { wallet: owner },
                },
            )

            // Verify owner
            const accountOwner = await account.read.owner()
            assert.equal(
                getAddress(accountOwner),
                getAddress(owner.account.address),
                'Account owner should be correct',
            )

            // Verify entryPoint reference
            const accountEntryPoint = await account.read.entryPoint()
            assert.ok(accountEntryPoint, 'Account should have EntryPoint reference')
        })
    })

    describe('Factory Determinism', () => {
        it('Should generate same address for same owner and salt', async () => {
            const { accountFactory, owner } = await deployAAFixture()

            // Get address multiple times with same parameters
            const address1 = await accountFactory.read.getAddress([owner.account.address, 5n])
            const address2 = await accountFactory.read.getAddress([owner.account.address, 5n])
            const address3 = await accountFactory.read.getAddress([owner.account.address, 5n])

            assert.equal(address1, address2, 'Same parameters should give same address')
            assert.equal(address2, address3, 'Same parameters should give same address')
        })

        it('Should generate different addresses for different owners', async () => {
            const { accountFactory, owner, user } = await deployAAFixture()

            const addressOwner = await accountFactory.read.getAddress([owner.account.address, 0n])
            const addressUser = await accountFactory.read.getAddress([user.account.address, 0n])

            assert.notEqual(
                addressOwner,
                addressUser,
                'Different owners should get different addresses',
            )
        })
    })
})

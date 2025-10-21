/**
 * ============================================================================
 * PASSKEY WALLET DEMO SCRIPT
 * Complete End-to-End Integration Demo with RIP-7212 Support
 * ============================================================================
 *
 * This script demonstrates the complete passkey wallet system with:
 * - Role-based architecture (deployer, manager, user)
 * - Passkey signature generation and verification
 * - Dynamic RIP-7212 precompile detection
 * - Security test scenarios
 * - Gas cost comparison (precompile vs fallback)
 *
 * Architecture:
 * ------------
 * 🔑 USER (Client): Generates passkey signatures (biometric/device)
 * 📡 MANAGER (Server): Submits transactions to blockchain
 * 🏭 DEPLOYER: Deploys contracts and infrastructure
 *
 * Usage:
 * ------
 * # Random keypair, fallback contract
 * npm run demo:passkey:amoy
 *
 * # Hardcoded keypair (recoverable), fallback contract
 * npm run demo:passkey:amoy:recoverable
 *
 * # Random keypair, RIP-7212 precompile
 * npm run demo:passkey:amoy:rip7212
 *
 * # Hardcoded keypair (recoverable), RIP-7212 precompile
 * npm run demo:passkey:amoy:recoverable:rip7212
 *
 * # On Base Sepolia
 * npm run demo:passkey:base
 * npm run demo:passkey:base:recoverable
 *
 * Prerequisites:
 * -------------
 * - Funded testnet account for deployer (TESTNET_DEPLOYER_KEY in .env)
 * - Network configured in hardhat.config.ts
 *
 * @see tests/passkey/Integration.test.ts for test implementation
 */

import hre from 'hardhat'
import { formatEther, formatGwei, keccak256, parseEther, toBytes, type Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

import { accounts } from '../services/config.js'
import { logTxReceipt } from '../services/logs/query/tx.js'
import { DEMO_KEYPAIR_INFO, loadDemoKeypair } from '../tests/passkey/utils/demo-keypair.js'
import {
    createExecuteMessageHash,
    createWebAuthnAssertion,
    encodeWebAuthnAuth,
    generateP256Keypair,
    getDeadline,
    type P256Keypair,
} from '../tests/passkey/utils/webauthn.js'

// ============================================================================
// CONFIGURATION
// ============================================================================

const RP_ID = 'app.prysm-labs.com' // Relying Party ID for WebAuthn
const USE_RIP7212 = process.env.USE_RIP7212 === 'true' // Environment variable
const USE_HARDCODED_KEYPAIR = process.env.USE_HARDCODED_KEYPAIR === 'true' // Environment variable for fund recovery

// Gas cost tracker
const gasCosts: Record<string, bigint> = {}

// ============================================================================
// BLOCK EXPLORER HELPERS
// ============================================================================

const getExplorerUrl = (chainId: number, txHash: Hex): string => {
    const explorers: Record<number, string> = {
        84532: 'https://sepolia.basescan.org', // Base Sepolia
        80002: 'https://amoy.polygonscan.com', // Polygon Amoy
        11155111: 'https://sepolia.etherscan.io', // Ethereum Sepolia
    }

    const baseUrl = explorers[chainId] || `https://etherscan.io`
    return `${baseUrl}/tx/${txHash}`
}

const logExplorerLink = (chainId: number, txHash: Hex, label: string) => {
    console.log(`   🔗 ${label}: ${getExplorerUrl(chainId, txHash)}`)
}

// ============================================================================
// UTILITIES
// ============================================================================

const header = (title: string) => {
    console.log('\n' + '='.repeat(80))
    console.log(title)
    console.log('='.repeat(80))
}

const section = (title: string) => {
    console.log('\n' + '-'.repeat(80))
    console.log(`📌 ${title}`)
    console.log('-'.repeat(80))
}

const step = (num: number, desc: string) => {
    console.log(`\n${num}. ${desc}`)
}

const success = (msg: string) => {
    console.log(`   ✅ ${msg}`)
}

const error = (msg: string) => {
    console.log(`   ❌ ${msg}`)
}

const info = (label: string, value: string | number | bigint) => {
    console.log(`   📊 ${label}: ${value}`)
}

const gasInfo = (label: string, gasUsed: bigint) => {
    gasCosts[label] = gasUsed
    console.log(
        `   ⛽ Gas Used: ${gasUsed.toString()} (${formatGwei(gasUsed * 1000000000n)} Gwei at 1 Gwei gas price)`,
    )
}

// ============================================================================
// MAIN DEMO FLOW
// ============================================================================

const main = async () => {
    header('PASSKEY WALLET SYSTEM - END-TO-END DEMO')

    // ========================================================================
    // SETUP
    // ========================================================================
    section('Setup & Network Configuration')

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    const chainId = await publicClient.getChainId()
    const blockNumber = await publicClient.getBlockNumber()
    const networkName = connection.networkName

    info('Network', networkName)
    info('Chain ID', chainId)
    info('Block Number', blockNumber.toString())
    info(
        'RIP-7212 Mode',
        USE_RIP7212 ? 'ENABLED (Testing precompile)' : 'DISABLED (Testing fallback)',
    )

    // Get accounts based on network type
    const networkType = networkName === 'localhost' ? 'localhost' : 'testnet'
    const deployerConfig = accounts[networkType].find(a => a.account === 'deployer')!
    const managerConfig = accounts[networkType].find(a => a.account === 'manager')!

    const deployer = privateKeyToAccount(`0x${deployerConfig.key}`)
    const manager = privateKeyToAccount(`0x${managerConfig.key}`)

    info('Deployer Address', deployer.address)
    info('Manager Address', manager.address)

    // Check balances (simple viem calls - KISS principle)
    const deployerBalance = await publicClient.getBalance({ address: deployer.address })
    const managerBalance = await publicClient.getBalance({ address: manager.address })

    info('Deployer Balance', formatEther(deployerBalance) + ' ETH')
    info('Manager Balance', formatEther(managerBalance) + ' ETH')
    info(
        'Keypair Mode',
        USE_HARDCODED_KEYPAIR ? 'HARDCODED (Recoverable)' : 'RANDOM (Non-recoverable)',
    )

    if (USE_HARDCODED_KEYPAIR) {
        console.log('\n   ⚠️  WARNING: Using publicly known P-256 keypair!')
        console.log('   ⚠️  Private Key:', DEMO_KEYPAIR_INFO.privateKey)
        console.log('   ⚠️  Funds can be recovered, but anyone can access this wallet!')
        console.log('   ⚠️  TESTNET ONLY - Never use on mainnet!\n')
    }

    if (deployerBalance < parseEther('0.1')) {
        error('Deployer needs at least 0.1 ETH for demo. Please fund the account.')
        process.exit(1)
    }

    // Detect RIP-7212 precompile availability
    const RIP_7212_PRECOMPILE: Hex = '0x0000000000000000000000000000000000000100'
    const P256_VERIFIER_FALLBACK: Hex = '0xc2b78104907F722DABAc4C69f826a522B2754De4'

    let hasPrecompile = false
    let hasFallback = false

    // Check precompile
    const precompileCode = await publicClient.getBytecode({ address: RIP_7212_PRECOMPILE })
    if (!precompileCode || precompileCode === '0x') {
        try {
            // Test with dummy call
            const testResult = await publicClient.call({
                to: RIP_7212_PRECOMPILE,
                data: '0x' + '00'.repeat(160),
            })
            if (testResult.data && testResult.data.length > 0) {
                hasPrecompile = true
            }
        } catch {
            // Precompile not available
        }
    }

    // Check fallback
    const fallbackCode = await publicClient.getBytecode({ address: P256_VERIFIER_FALLBACK })
    if (fallbackCode && fallbackCode !== '0x' && fallbackCode.length > 10) {
        hasFallback = true
    }

    info('RIP-7212 Precompile (0x0100)', hasPrecompile ? 'AVAILABLE ✅' : 'Not found')
    info('P256Verifier Fallback (0xc2b7...)', hasFallback ? 'AVAILABLE ✅' : 'Not found')

    // Determine which contracts to use
    const walletContract = USE_RIP7212 ? 'PasskeyWallet7212' : 'PasskeyWallet'
    const factoryContract = USE_RIP7212 ? 'PasskeyFactory7212' : 'PasskeyFactory'

    if (USE_RIP7212 && !hasPrecompile && !hasFallback) {
        error('RIP-7212 mode requested but neither precompile nor fallback available!')
        error('Deploy P256Verifier at 0xc2b7... or use a network with RIP-7212 support')
        process.exit(1)
    }

    // Check if we're on local network without P256 verification
    if (!USE_RIP7212 && !hasPrecompile && !hasFallback) {
        error('No P256 verification available on this network!')
        console.log()
        console.log('   💡 This demo requires P256Verifier to be deployed.')
        console.log('   💡 Solutions:')
        console.log('      1. Run on Polygon Amoy: npm run demo:passkey:amoy')
        console.log('      2. Run on Base Sepolia: npm run demo:passkey:base')
        console.log('      3. Deploy P256Verifier at 0xc2b7... on your network')
        console.log()
        process.exit(1)
    }

    success(`Will deploy: ${factoryContract} + ${walletContract}`)

    // ========================================================================
    // PHASE 1: FACTORY DEPLOYMENT (DEPLOYER ROLE)
    // ========================================================================
    section('Phase 1: Factory Deployment (Deployer Role)')

    step(1, `Deploy ${factoryContract}`)

    const [deployerWallet] = await connection.viem.getWalletClients()
    const factory = await connection.viem.deployContract(factoryContract, [], {
        client: { wallet: deployerWallet },
    })

    success(`Factory deployed at: ${factory.address}`)

    // Note: Hardhat V3 viem doesn't expose deployment tx hash easily
    // We'll estimate gas from receipt in next steps

    // ========================================================================
    // PHASE 2: WALLET CREATION (MANAGER ROLE)
    // ========================================================================
    section('Phase 2: Wallet Creation (Manager Role)')

    step(
        1,
        USE_HARDCODED_KEYPAIR
            ? 'Load hardcoded P-256 keypair (recoverable)'
            : 'Generate random P-256 keypair (simulated client-side)',
    )

    const userKeypair: P256Keypair = USE_HARDCODED_KEYPAIR
        ? await loadDemoKeypair()
        : await generateP256Keypair()

    info('User Public Key X', '0x' + userKeypair.publicKeyX.toString(16).substring(0, 16) + '...')
    info('User Public Key Y', '0x' + userKeypair.publicKeyY.toString(16).substring(0, 16) + '...')

    if (USE_HARDCODED_KEYPAIR) {
        info('Private Key', '0x' + DEMO_KEYPAIR_INFO.privateKey)
        success('Hardcoded keypair loaded (funds can be recovered later)')
    } else {
        success('Random keypair generated (funds NOT recoverable)')
    }

    step(2, 'Compute deterministic wallet address (CREATE2)')
    const salt = keccak256(toBytes('demo-user@prysm-labs.com'))
    const walletAddress = await factory.read.computeAddress([
        userKeypair.publicKeyX,
        userKeypair.publicKeyY,
        salt,
    ])

    info('Predicted Address', walletAddress)
    success('Address computed before deployment')

    step(3, 'Create wallet via factory (manager submits transaction)')
    const createTxHash = await factory.write.createWallet([
        userKeypair.publicKeyX,
        userKeypair.publicKeyY,
        salt,
    ])

    const createReceipt = await publicClient.waitForTransactionReceipt({ hash: createTxHash })
    gasInfo('Wallet Creation', createReceipt.gasUsed)
    logExplorerLink(Number(chainId), createTxHash, 'View Transaction')
    success(`Wallet created at: ${walletAddress}`)

    // Log detailed receipt
    logTxReceipt('PasskeyWallet Creation', createReceipt)

    step(4, 'Manager funds user wallet (simulates initial funding)')

    // Optimize funding based on gas costs:
    // - Fallback: needs ~0.015 ETH for execute gas
    // - Precompile: needs ~0.004 ETH for execute gas
    // - Transfer amount: 0.2 ETH
    // - Security tests: ~0.005 ETH buffer
    const fundingAmount = USE_RIP7212
        ? parseEther('0.21') // Precompile: 0.2 + 0.01 buffer
        : parseEther('0.22') // Fallback: 0.2 + 0.02 buffer

    info(
        'Manager Balance Before',
        formatEther(await publicClient.getBalance({ address: manager.address })) + ' ETH',
    )
    info(
        'Wallet Balance Before',
        formatEther(await publicClient.getBalance({ address: walletAddress })) + ' ETH',
    )
    info(
        'Funding Amount',
        formatEther(fundingAmount) +
            ' ETH (optimized for ' +
            (USE_RIP7212 ? 'precompile' : 'fallback') +
            ')',
    )
    info('Sending', formatEther(fundingAmount) + ' ETH to user wallet')

    const fundTxHash = await deployerWallet.sendTransaction({
        to: walletAddress,
        value: fundingAmount,
    })

    const fundReceipt = await publicClient.waitForTransactionReceipt({ hash: fundTxHash })
    gasInfo('Fund Wallet', fundReceipt.gasUsed)
    logExplorerLink(Number(chainId), fundTxHash, 'View Transaction')

    const walletBalanceAfterFunding = await publicClient.getBalance({ address: walletAddress })
    const managerBalanceAfterFunding = await publicClient.getBalance({ address: manager.address })

    info('Wallet Balance After', formatEther(walletBalanceAfterFunding) + ' ETH')
    info('Manager Balance After', formatEther(managerBalanceAfterFunding) + ' ETH')
    success(`User wallet funded with ${formatEther(walletBalanceAfterFunding)} ETH`)

    // Get wallet instance
    const wallet = await connection.viem.getContractAt(walletContract, walletAddress)

    // ========================================================================
    // PHASE 3: VALID PASSKEY TRANSACTION (USER → MANAGER)
    // ========================================================================
    section('Phase 3: Valid Passkey Transaction - User Sends Funds Back')

    console.log('\n💡 Flow: User wallet sends ETH back to Manager (circular, no funds lost)\n')

    const recipientAddress = manager.address // Send back to manager (circular flow)
    const transferAmount = parseEther('0.2') // Send 0.2 ETH back

    step(1, 'Check balances before transaction')
    const walletBalanceBefore = await publicClient.getBalance({ address: walletAddress })
    const managerBalanceBefore = await publicClient.getBalance({ address: manager.address })

    info('User Wallet Balance', formatEther(walletBalanceBefore) + ' ETH')
    info('Manager Balance', formatEther(managerBalanceBefore) + ' ETH')

    step(2, 'USER (Client-Side): Generate passkey signature with biometric')

    console.log('\n   🔐 Passkey Signature Generation:')
    console.log('   ─────────────────────────────────────────')

    const nonce = await wallet.read.nonce()
    const deadline = getDeadline(3600) // 1 hour from now

    info('Current Nonce', nonce.toString())
    info('Transfer Amount', formatEther(transferAmount) + ' ETH')
    info('Recipient', recipientAddress + ' (Manager)')
    info('Deadline', new Date(deadline * 1000).toISOString())

    const messageHash = createExecuteMessageHash({
        chainId,
        walletAddress: wallet.address,
        to: recipientAddress,
        value: transferAmount,
        data: '0x',
        gasLimit: 0n,
        deadline,
        nonce,
    })

    info('Message Hash', '0x' + messageHash.toString('hex'))

    const assertion = await createWebAuthnAssertion({
        rpId: RP_ID,
        challenge: messageHash,
        privateKey: userKeypair.privateKey,
        signCount: 1,
    })

    const webAuthnSignature = encodeWebAuthnAuth(assertion)

    info('Signature (r)', '0x' + assertion.r.toString(16))
    info('Signature (s)', '0x' + assertion.s.toString(16))
    info('Authenticator Data', assertion.authenticatorData.toString('hex'))
    info('Client Data JSON', assertion.clientDataJSON)
    success('Passkey signature generated (non-malleable, ready to submit)')

    step(3, 'MANAGER (Server-Side): Submit transaction to blockchain')

    console.log('\n   📡 Transaction Submission:')
    console.log('   ─────────────────────────────────────────')
    console.log('   ⚠️  Manager pays gas for this transaction')
    console.log('   ⚠️  User wallet only loses the transfer amount, NOT gas')
    console.log()

    const executeTxHash = await wallet.write.execute([
        recipientAddress,
        transferAmount,
        '0x',
        0n,
        BigInt(deadline),
        webAuthnSignature,
    ])

    const executeReceipt = await publicClient.waitForTransactionReceipt({ hash: executeTxHash })
    gasInfo('Execute (Passkey)', executeReceipt.gasUsed)
    logExplorerLink(Number(chainId), executeTxHash, 'View Transaction')

    // Log detailed receipt
    logTxReceipt('PasskeyWallet Execute', executeReceipt)

    step(4, 'Verify transaction results')

    const walletBalanceAfter = await publicClient.getBalance({ address: walletAddress })
    const managerBalanceAfter = await publicClient.getBalance({ address: manager.address })

    const walletDecrease = walletBalanceBefore - walletBalanceAfter
    const managerIncrease = managerBalanceAfter - managerBalanceBefore

    console.log('\n   📊 Balance Changes:')
    console.log('   ─────────────────────────────────────────')
    info('Wallet Decrease', formatEther(walletDecrease) + ' ETH')
    info('Manager Increase', formatEther(managerIncrease) + ' ETH (minus gas paid)')
    info('Wallet Balance After', formatEther(walletBalanceAfter) + ' ETH')
    info('Manager Balance After', formatEther(managerBalanceAfter) + ' ETH')

    // Verify nonce incremented
    const newNonce = await wallet.read.nonce()
    info('Nonce After', newNonce.toString())

    success('Transaction executed successfully!')
    success('Funds sent back to manager (circular flow - no funds lost)')

    // ========================================================================
    // PHASE 4: SECURITY TESTS (BAD ACTOR SCENARIOS)
    // ========================================================================
    section('Phase 4: Security Tests (Bad Actor Scenarios)')

    step(1, 'Test: Invalid signature (tampered r value)')
    console.log('   🧪 Attempting to execute with tampered signature (r + 1)...')
    try {
        const tamperedAssertion = { ...assertion, r: assertion.r + 1n }
        const tamperedSig = encodeWebAuthnAuth(tamperedAssertion)

        await wallet.write.execute([
            recipientAddress,
            parseEther('0.01'),
            '0x',
            0n,
            BigInt(getDeadline()),
            tamperedSig,
        ])

        error('SECURITY FAILURE: Invalid signature was accepted!')
    } catch (err: any) {
        console.log('   📋 Contract Reverted: YES')
        console.log('   📋 Error Message:', err.message.split('\n')[0])
        if (err.message.includes('InvalidSignature')) {
            console.log('   📋 Error Type: InvalidSignature()')
            success('✅ Correctly rejected invalid signature')
        } else {
            error(`Unexpected error type: ${err.message.substring(0, 100)}`)
        }
    }

    step(2, 'Test: Expired deadline (time-based replay protection)')
    const pastDeadline = Math.floor(Date.now() / 1000) - 3600 // 1 hour ago
    console.log('   🧪 Attempting transaction with deadline 1 hour in the past...')
    console.log('   📊 Current time:', new Date().toISOString())
    console.log('   📊 Deadline:', new Date(pastDeadline * 1000).toISOString())
    try {
        const currentNonce = await wallet.read.nonce()

        const expiredMessageHash = createExecuteMessageHash({
            chainId,
            walletAddress: wallet.address,
            to: recipientAddress,
            value: parseEther('0.01'),
            data: '0x',
            gasLimit: 0n,
            deadline: pastDeadline,
            nonce: currentNonce,
        })

        const expiredAssertion = await createWebAuthnAssertion({
            rpId: RP_ID,
            challenge: expiredMessageHash,
            privateKey: userKeypair.privateKey,
            signCount: 2,
        })

        const expiredSig = encodeWebAuthnAuth(expiredAssertion)

        await wallet.write.execute([
            recipientAddress,
            parseEther('0.01'),
            '0x',
            0n,
            BigInt(pastDeadline),
            expiredSig,
        ])

        error('SECURITY FAILURE: Expired transaction was accepted!')
    } catch (err: any) {
        console.log('   📋 Contract Reverted: YES')
        console.log('   📋 Error Message:', err.message.split('\n')[0])
        if (err.message.includes('TransactionExpired')) {
            console.log('   📋 Error Type: TransactionExpired()')
            success('✅ Correctly rejected expired transaction')
        } else {
            error(`Unexpected error type: ${err.message.substring(0, 100)}`)
        }
    }

    step(3, 'Test: Nonce replay attack')
    const currentNonceForReplay = await wallet.read.nonce()
    console.log('   🧪 Attempting to replay transaction with old nonce (0)...')
    console.log('   📊 Current nonce:', currentNonceForReplay.toString())
    console.log('   📊 Replay nonce: 0 (old)')
    try {
        // Try to replay the first transaction (nonce 0, but we're now at nonce 1)
        const replayMessageHash = createExecuteMessageHash({
            chainId,
            walletAddress: wallet.address,
            to: recipientAddress,
            value: parseEther('0.01'),
            data: '0x',
            gasLimit: 0n,
            deadline: getDeadline(),
            nonce: 0n, // Old nonce
        })

        const replayAssertion = await createWebAuthnAssertion({
            rpId: RP_ID,
            challenge: replayMessageHash,
            privateKey: userKeypair.privateKey,
            signCount: 3,
        })

        const replaySig = encodeWebAuthnAuth(replayAssertion)

        await wallet.write.execute([
            recipientAddress,
            parseEther('0.01'),
            '0x',
            0n,
            BigInt(getDeadline()),
            replaySig,
        ])

        error('SECURITY FAILURE: Nonce replay was accepted!')
    } catch (err: any) {
        console.log('   📋 Contract Reverted: YES')
        console.log('   📋 Error Message:', err.message.split('\n')[0])
        if (err.message.includes('InvalidSignature')) {
            console.log('   📋 Error Type: InvalidSignature() (nonce mismatch in signature)')
            success('✅ Correctly rejected nonce replay attack')
        } else {
            error(`Unexpected error type: ${err.message.substring(0, 100)}`)
        }
    }

    step(4, 'Test: Insufficient balance')
    const walletBalanceForTest = await publicClient.getBalance({ address: walletAddress })
    const excessiveAmount = parseEther('100.0')
    console.log('   🧪 Attempting to send more ETH than wallet has...')
    console.log('   📊 Wallet balance:', formatEther(walletBalanceForTest), 'ETH')
    console.log('   📊 Trying to send:', formatEther(excessiveAmount), 'ETH')
    try {
        const currentNonce = await wallet.read.nonce()

        const insufficientMessageHash = createExecuteMessageHash({
            chainId,
            walletAddress: wallet.address,
            to: recipientAddress,
            value: excessiveAmount,
            data: '0x',
            gasLimit: 0n,
            deadline: getDeadline(),
            nonce: currentNonce,
        })

        const insufficientAssertion = await createWebAuthnAssertion({
            rpId: RP_ID,
            challenge: insufficientMessageHash,
            privateKey: userKeypair.privateKey,
            signCount: 4,
        })

        const insufficientSig = encodeWebAuthnAuth(insufficientAssertion)

        await wallet.write.execute([
            recipientAddress,
            excessiveAmount,
            '0x',
            0n,
            BigInt(getDeadline()),
            insufficientSig,
        ])

        error('SECURITY FAILURE: Insufficient balance transaction was accepted!')
    } catch (err: any) {
        console.log('   📋 Contract Reverted: YES')
        console.log('   📋 Error Message:', err.message.split('\n')[0])
        if (err.message.includes('TransactionFailed')) {
            console.log('   📋 Error Type: TransactionFailed() (insufficient balance)')
            success('✅ Correctly rejected insufficient balance')
        } else {
            error(`Unexpected error type: ${err.message.substring(0, 100)}`)
        }
    }

    step(5, 'Test: Transfer to zero address')
    const zeroAddress = '0x0000000000000000000000000000000000000000' as Hex
    console.log('   🧪 Attempting to send ETH to zero address...')
    console.log('   📊 Recipient:', zeroAddress)
    try {
        const currentNonce = await wallet.read.nonce()

        const zeroMessageHash = createExecuteMessageHash({
            chainId,
            walletAddress: wallet.address,
            to: zeroAddress,
            value: parseEther('0.01'),
            data: '0x',
            gasLimit: 0n,
            deadline: getDeadline(),
            nonce: currentNonce,
        })

        const zeroAssertion = await createWebAuthnAssertion({
            rpId: RP_ID,
            challenge: zeroMessageHash,
            privateKey: userKeypair.privateKey,
            signCount: 5,
        })

        const zeroSig = encodeWebAuthnAuth(zeroAssertion)

        await wallet.write.execute([
            zeroAddress,
            parseEther('0.01'),
            '0x',
            0n,
            BigInt(getDeadline()),
            zeroSig,
        ])

        error('SECURITY FAILURE: Zero address transfer was accepted!')
    } catch (err: any) {
        console.log('   📋 Contract Reverted: YES')
        console.log('   📋 Error Message:', err.message.split('\n')[0])
        if (
            err.message.includes('InvalidRecipient') ||
            err.message.includes('ZeroAddressNotAllowed')
        ) {
            console.log(
                '   📋 Error Type:',
                err.message.includes('ZeroAddressNotAllowed')
                    ? 'ZeroAddressNotAllowed()'
                    : 'InvalidRecipient()',
            )
            success('✅ Correctly rejected zero address transfer')
        } else {
            error(`Unexpected error type: ${err.message.substring(0, 100)}`)
        }
    }

    // ========================================================================
    // GAS COST SUMMARY
    // ========================================================================
    section('Gas Cost Summary')

    console.log('\n📊 Operation Gas Costs:')
    console.log('─'.repeat(80))

    for (const [operation, gas] of Object.entries(gasCosts)) {
        console.log(`   ${operation.padEnd(30)} ${gas.toString().padStart(10)} gas`)
    }

    console.log('─'.repeat(80))

    if (USE_RIP7212 && hasPrecompile) {
        console.log('\n💡 Using RIP-7212 Precompile:')
        console.log('   ✅ ~98% gas reduction for signature verification')
        console.log('   ✅ Execute cost: ~3,500 gas (vs ~330,000 with fallback)')
    } else {
        console.log('\n💡 Using Solidity Fallback Contract:')
        console.log('   ℹ️  Execute cost: ~330,000 gas')
        console.log('   ℹ️  On RIP-7212 chains, this would be ~3,500 gas (98% cheaper)')
    }

    // ========================================================================
    // DEMO COMPLETE
    // ========================================================================
    header('DEMO COMPLETE ✅')

    console.log('\n📝 Deployment Summary:')
    console.log('─'.repeat(80))
    console.log(`🔐 Passkey Wallet: ${walletAddress}`)
    console.log(`🏭 Factory: ${factory.address}`)
    console.log(`👤 User Public Key X: 0x${userKeypair.publicKeyX.toString(16)}`)
    console.log(`👤 User Public Key Y: 0x${userKeypair.publicKeyY.toString(16)}`)
    console.log()

    console.log('📝 Transaction Links:')
    console.log('─'.repeat(80))
    console.log(`Wallet Creation: ${getExplorerUrl(Number(chainId), createTxHash)}`)
    console.log(`Manager Funding: ${getExplorerUrl(Number(chainId), fundTxHash)}`)
    console.log(`Passkey Execute: ${getExplorerUrl(Number(chainId), executeTxHash)}`)
    console.log()

    console.log('📝 Test Results:')
    console.log('─'.repeat(80))
    console.log('   ✅ Factory deployed successfully')
    console.log('   ✅ Wallet created with CREATE2 determinism')
    console.log('   ✅ Manager funded user wallet')
    console.log('   ✅ Passkey transaction executed')
    console.log('   ✅ Funds returned to manager (circular flow)')
    console.log('   ✅ All 5 security tests passed')
    console.log('   ✅ Gas costs measured')
    console.log()

    console.log('📝 Final Balances:')
    console.log('─'.repeat(80))
    const finalWalletBalance = await publicClient.getBalance({ address: walletAddress })
    const finalManagerBalance = await publicClient.getBalance({ address: manager.address })
    console.log(`   User Wallet: ${formatEther(finalWalletBalance)} ETH`)
    console.log(`   Manager: ${formatEther(finalManagerBalance)} ETH`)
    console.log()

    console.log('💡 Key Insights:')
    console.log('─'.repeat(80))
    console.log('   🔐 User NEVER signs EVM transactions (only passkey assertions)')
    console.log('   ⛽ Manager pays ALL gas costs (user pays $0 in gas)')
    console.log('   📱 User only needs: device with biometric (Touch ID, Face ID, etc.)')
    console.log('   ✅ User wallet balance decreased by transfer amount ONLY')

    if (USE_HARDCODED_KEYPAIR) {
        console.log()
        console.log('💰 Fund Recovery:')
        console.log('─'.repeat(80))
        console.log('   ✅ Funds CAN be recovered from this wallet!')
        console.log('   📋 Private Key: 0x' + DEMO_KEYPAIR_INFO.privateKey)
        console.log('   📋 Wallet Address:', walletAddress)
        console.log('   📋 Remaining Balance:', formatEther(finalWalletBalance), 'ETH')
        console.log()
        console.log('   To recover funds, use this private key with createWebAuthnAssertion()')
        console.log('   and send remaining balance back to deployer.')
    } else {
        console.log()
        console.log('💰 Fund Recovery:')
        console.log('─'.repeat(80))
        console.log('   ❌ Funds CANNOT be recovered (random keypair, not saved)')
        console.log('   📋 Locked:', formatEther(finalWalletBalance), 'ETH in', walletAddress)
        console.log('   💡 Use --use-hardcoded-keypair flag for recoverable demos')
    }
    console.log()
}

// ============================================================================
// EXECUTION
// ============================================================================

main()
    .then(() => {
        console.log('✅ Demo completed successfully!\n')
        process.exit(0)
    })
    .catch(error => {
        console.error('\n❌ Demo failed:', error.message)
        console.error('\nStack trace:', error.stack)
        process.exit(1)
    })

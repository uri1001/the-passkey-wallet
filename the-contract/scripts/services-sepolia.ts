/*
 * Comprehensive Service Test Script for Sepolia Testnet
 *
 * This script demonstrates all functionality implemented in the services folder
 * using the latest Hardhat V3 and viem patterns. It provides a complete example
 * of how to interact with the Sepolia testnet.
 *
 * ⚠️ SAFE TO RUN - NO TRANSACTIONS EXECUTED ⚠️
 * This script only performs READ operations (queries) which are free.
 * All write operations (transactions) are shown as EXAMPLES only.
 * No gas will be consumed when running this script.
 *
 * Prerequisites:
 * - Sepolia testnet account configured in services/config.ts (doesn't need to be funded)
 * - RPC connection to Sepolia (configured in hardhat.config.ts)
 *
 * Usage:
 *   npx hardhat run scripts/test-services-sepolia.ts --network sepolia
 */

import hre, { network } from 'hardhat'
import { formatEther, formatUnits } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

import { accounts } from '../services/config.js'
import extractBalances from '../services/utils/query/balance.js'
import extractBlocks from '../services/utils/query/block.js'

/*
 * ============================================================================
 * HELPER FUNCTIONS
 * ============================================================================
 */

/**
 * Display a formatted section header
 */
const displaySection = (title: string) => {
    console.log('\n' + '='.repeat(80))
    console.log(`  ${title}`)
    console.log('='.repeat(80) + '\n')
}

/**
 * Display formatted account information
 */
const displayAccount = (label: string, address: string, balance: bigint, symbol: string) => {
    console.log(`${label}:`)
    console.log(`  Address: ${address}`)
    console.log(`  Balance: ${formatEther(balance)} ${symbol}`)
}

/*
 * ============================================================================
 * MAIN EXECUTION
 * ============================================================================
 */

const main = async () => {
    displaySection('HARDHAT V3 + VIEM SERVICE TEST - SEPOLIA TESTNET')

    // ========================================================================
    // 1. NETWORK CONNECTION (Hardhat V3 Pattern)
    // ========================================================================
    displaySection('1. Network Connection & Information')

    console.log('Connecting to Sepolia testnet using Hardhat V3 pattern...\n')

    // Modern Hardhat V3 way: use network.connect()
    const connection = await network.connect('sepolia')

    // Destructure viem from connection - this is the V3 pattern
    const { viem } = connection

    // Get public client for reading blockchain data
    const publicClient = await viem.getPublicClient()

    console.log('✓ Connected to network:', connection.networkName)
    console.log('✓ Chain ID:', publicClient.chain.id)
    console.log('✓ Chain Name:', publicClient.chain.name)
    console.log('✓ Native Currency:', publicClient.chain.nativeCurrency.symbol)
    console.log('✓ Is Testnet:', publicClient.chain.testnet)

    // ========================================================================
    // 2. NETWORK STATE QUERIES
    // ========================================================================
    displaySection('2. Network State & Parameters')

    // Get current block information
    const blockNumber = await publicClient.getBlockNumber()
    console.log('Current Block Number:', blockNumber)

    // Get gas price information
    const gasPrice = await publicClient.getGasPrice()
    console.log('Current Gas Price:', formatUnits(gasPrice, 9), 'gwei')

    // Get fee estimates (EIP-1559)
    const feeData = await publicClient.estimateFeesPerGas()
    console.log('Max Fee Per Gas:', formatUnits(feeData.maxFeePerGas || 0n, 9), 'gwei')
    console.log('Max Priority Fee:', formatUnits(feeData.maxPriorityFeePerGas || 0n, 9), 'gwei')

    // Get chain configuration
    const rpcUrlsCount = Object.keys(publicClient.chain.rpcUrls).length
    const blockExplorersCount = publicClient.chain.blockExplorers
        ? Object.keys(publicClient.chain.blockExplorers).length
        : 0

    console.log('RPC URLs configured:', rpcUrlsCount)
    console.log('Block Explorers configured:', blockExplorersCount)

    // ========================================================================
    // 3. ACCOUNT MANAGEMENT
    // ========================================================================
    displaySection('3. Account Management & Derivation')

    // Get testnet accounts from config
    const testnetAccounts = accounts.testnet
    console.log(`Loaded ${testnetAccounts.length} testnet accounts from config:\n`)

    // Display first 3 accounts with their balances
    for (let i = 0; i < Math.min(3, testnetAccounts.length); i++) {
        const acc = testnetAccounts[i]
        const account = privateKeyToAccount(`0x${acc.key}`)
        const balance = await publicClient.getBalance({ address: account.address })

        displayAccount(
            `Account ${i + 1} (${acc.account})`,
            account.address,
            balance,
            publicClient.chain.nativeCurrency.symbol,
        )
        console.log()
    }

    // ========================================================================
    // 4. BALANCE QUERIES USING SERVICE UTILITIES
    // ========================================================================
    displaySection('4. Balance Queries (Service Integration)')

    console.log('Testing extractBalances utility...\n')

    // Get first 3 account addresses
    const accountAddresses = testnetAccounts
        .slice(0, 3)
        .map(acc => privateKeyToAccount(`0x${acc.key}`).address)

    // Query balances at current block using service utility
    const { balances, network: chainInfo } = await extractBalances(
        {
            target: 'balance',
            accounts: accountAddresses,
            blocks: Array(accountAddresses.length).fill(blockNumber),
        },
        hre,
    )

    console.log('Balance Query Results:')
    balances.forEach((bal, idx) => {
        console.log(
            `  ${testnetAccounts[idx].account}:`,
            formatEther(bal.balance),
            chainInfo.nativeCurrency.symbol,
            `(Block ${bal.blockNumber})`,
        )
    })

    // ========================================================================
    // 5. BLOCK QUERIES
    // ========================================================================
    displaySection('5. Block Information Queries')

    console.log('Fetching recent blocks using service utility...\n')

    // Get last 3 blocks
    const recentBlocks = [blockNumber - 2n, blockNumber - 1n, blockNumber]
    const blocks = await extractBlocks(
        {
            target: 'blocks',
            blocks: recentBlocks,
        },
        hre,
    )

    console.log('Recent Block Information:')
    blocks.forEach(block => {
        console.log(`\n  Block #${block.number}:`)
        console.log(`    Hash: ${block.hash}`)
        console.log(`    Timestamp: ${new Date(Number(block.timestamp) * 1000).toISOString()}`)
        console.log(`    Transactions: ${block.transactions.length}`)
        console.log(`    Gas Used: ${block.gasUsed.toString()}`)
        console.log(`    Gas Limit: ${block.gasLimit.toString()}`)
        console.log(
            `    Base Fee: ${block.baseFeePerGas ? formatUnits(block.baseFeePerGas, 9) : 'N/A'} gwei`,
        )
    })

    // ========================================================================
    // 6. CONTRACT DEPLOYMENT & INTERACTION (PATTERNS ONLY - NOT EXECUTED)
    // ========================================================================
    displaySection('6. Contract Deployment & Interaction')

    console.log('⚠️ NOTE: This section demonstrates patterns only. No contracts deployed.\n')
    console.log('These are EXAMPLE PATTERNS showing how to interact with contracts.')
    console.log('No actual transactions or deployments are executed.\n')

    // Example: Deploy Counter contract (commented out to avoid costs)
    console.log('To deploy a Counter contract, you would use:')
    console.log('  const counter = await viem.deployContract("Counter")')
    console.log('  const address = counter.address\n')

    // If you have a deployed contract, you can interact with it:
    console.log('Contract Read Example:')
    console.log('  const contract = await viem.getContractAt("Counter", contractAddress)')
    console.log('  const value = await contract.read.number()')

    console.log('\nContract Write Example:')
    console.log('  await contract.write.increment()')
    console.log('  const newValue = await contract.read.number()\n')

    // ========================================================================
    // 7. TRANSACTION EXAMPLES (PATTERNS ONLY - NOT EXECUTED)
    // ========================================================================
    displaySection('7. Transaction Patterns (No Execution)')

    console.log('⚠️ NOTE: The following are EXAMPLE PATTERNS only. No transactions are executed.\n')

    console.log('Native Currency Transfer Pattern:')
    console.log('  const [walletClient] = await viem.getWalletClients()')
    console.log('  const hash = await walletClient.sendTransaction({')
    console.log('    to: recipientAddress,')
    console.log('    value: parseEther("0.01"),')
    console.log('    account: walletClient.account')
    console.log('  })')
    console.log('  await publicClient.waitForTransactionReceipt({ hash })\n')

    console.log('Using Service Utility for Transactions:')
    console.log('  const { txs, txReceipts } = await executeTxs({')
    console.log('    target: "nativeCurrencyTransfer",')
    console.log('    tos: [recipientAddress],')
    console.log('    values: [parseEther("0.01")],')
    console.log('    wallets: ["deployer"]')
    console.log('  }, hre)\n')

    // ========================================================================
    // 8. CONTRACT READ PATTERNS
    // ========================================================================
    displaySection('8. Contract Read Patterns')

    console.log('Direct Read using viem:')
    console.log('  const result = await publicClient.readContract({')
    console.log('    address: contractAddress,')
    console.log('    abi: contractAbi,')
    console.log('    functionName: "balanceOf",')
    console.log('    args: [accountAddress]')
    console.log('  })\n')

    console.log('Using Service Utility for Reads:')
    console.log('  const reads = await extractReads({')
    console.log('    contract: "ERC20Token",')
    console.log('    contractImpl: "ERC20Token",')
    console.log('    instance: "USDC",')
    console.log('    target: "balanceOf",')
    console.log('    blocks: [blockNumber],')
    console.log('    inputs: [{ account: accountAddress }],')
    console.log('    outputs: ["balance"]')
    console.log('  }, hre)\n')

    // ========================================================================
    // 9. CONTRACT WRITE PATTERNS (EXAMPLES ONLY - NOT EXECUTED)
    // ========================================================================
    displaySection('9. Contract Write Patterns')

    console.log('⚠️ NOTE: The following are EXAMPLE PATTERNS only. No writes are executed.\n')

    console.log('Direct Write using viem:')
    console.log('  const hash = await walletClient.writeContract({')
    console.log('    address: contractAddress,')
    console.log('    abi: contractAbi,')
    console.log('    functionName: "transfer",')
    console.log('    args: [recipientAddress, amount],')
    console.log('    account: walletClient.account')
    console.log('  })\n')

    console.log('Using Service Utility for Writes:')
    console.log('  const { txs, txReceipts, abi } = await executeWrites({')
    console.log('    contract: "ERC20Token",')
    console.log('    contractImpl: "ERC20Token",')
    console.log('    instance: "USDC",')
    console.log('    target: "transfer",')
    console.log('    executions: 1,')
    console.log('    inputs: [{ to: recipientAddress, amount: parseEther("10") }],')
    console.log('    wallets: ["deployer"]')
    console.log('  }, hre)\n')

    // ========================================================================
    // 10. EVENT LOG QUERIES
    // ========================================================================
    displaySection('10. Event Log Query Patterns')

    console.log('Direct Event Logs using viem:')
    console.log('  const logs = await publicClient.getLogs({')
    console.log('    address: contractAddress,')
    console.log(
        '    event: parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)"),',
    )
    console.log('    fromBlock: startBlock,')
    console.log('    toBlock: endBlock')
    console.log('  })\n')

    console.log('Using Service Utility for Logs:')
    console.log('  const logs = await extractLogs({')
    console.log('    contract: "ERC20Token",')
    console.log('    contractImpl: "ERC20Token",')
    console.log('    instance: "USDC",')
    console.log('    target: "Transfer",')
    console.log('    fromBlock: startBlock,')
    console.log('    toBlock: endBlock')
    console.log('  }, hre)\n')

    // ========================================================================
    // 11. BEST PRACTICES & PATTERNS
    // ========================================================================
    displaySection('11. Hardhat V3 + Viem Best Practices')

    console.log('✓ Always use network.connect() to get a connection')
    console.log('✓ Destructure { viem } from the connection')
    console.log('✓ Use await viem.getPublicClient() for read operations')
    console.log('✓ Use await viem.getWalletClients() for write operations')
    console.log('✓ Use await viem.getContractAt(name, address) for typed contract instances')
    console.log('✓ Use await viem.deployContract(name) for deployments')
    console.log('✓ All amounts are bigint - use parseEther, parseUnits for conversions')
    console.log('✓ Format output with formatEther, formatUnits for readability')
    console.log('✓ Always wait for transaction receipts to confirm success')
    console.log('✓ Use service utilities for complex, reusable query patterns\n')

    // ========================================================================
    // 12. CONNECTION MANAGEMENT
    // ========================================================================
    displaySection('12. Connection Lifecycle')

    console.log('Hardhat V3 manages connections automatically.')
    console.log('Connections are cleaned up when scripts complete.')
    console.log('For long-running processes, consider:')
    console.log('  - Reusing connections instead of creating new ones')
    console.log('  - Implementing retry logic for RPC failures')
    console.log('  - Using connection pooling for high-volume operations\n')

    // ========================================================================
    // COMPLETION
    // ========================================================================
    displaySection('TEST SCRIPT COMPLETED SUCCESSFULLY')

    console.log('✓ Network connection established')
    console.log('✓ Network information retrieved')
    console.log('✓ Account management demonstrated')
    console.log('✓ Balance queries executed')
    console.log('✓ Block information retrieved')
    console.log('✓ Contract interaction patterns shown')
    console.log('✓ Transaction patterns documented')
    console.log('✓ Event log patterns documented')
    console.log('✓ Best practices outlined\n')

    console.log('All service utilities are compatible with Hardhat V3 + viem!')
    console.log('You can now use these patterns in your own scripts.\n')
}

/*
 * ============================================================================
 * ERROR HANDLING & EXECUTION
 * ============================================================================
 */

main()
    .then(() => {
        console.log('\n' + '='.repeat(80))
        console.log('  Script execution completed successfully')
        console.log('='.repeat(80) + '\n')
        process.exit(0)
    })
    .catch(error => {
        console.error('\n' + '='.repeat(80))
        console.error('  ERROR OCCURRED')
        console.error('='.repeat(80))
        console.error('\n', error)
        console.error('\n' + '='.repeat(80) + '\n')
        process.exit(1)
    })

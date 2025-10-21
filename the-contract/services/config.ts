/*
 * Configuration - Hardhat V3
 *
 * Account Management:
 * -------------------
 * This file manages account configurations for different network types.
 *
 * Localhost Accounts:
 *   - Hard-coded test accounts from Hardhat's default mnemonic
 *   - Safe to commit as they're only for local testing
 *
 * Testnet/Mainnet Accounts:
 *   - Loaded from environment variables
 *   - IMPORTANT: Never commit real private keys!
 *   - For production, use Hardhat V3's keystore feature:
 *     npx hardhat keystore set TESTNET_DEPLOYER_KEY
 *
 * Hardhat V3 Best Practices:
 *   - Use configVariable() in hardhat.config.ts for network accounts
 *   - Use this module for service-level account selection logic
 *
 * Migration Notes:
 *   ✅ ESM module structure
 *   ✅ Compatible with viem account derivation (privateKeyToAccount)
 *   ✅ Supports Hardhat V3 network connection patterns
 */

/**
 * Account configuration for different roles
 */
type Account = {
    /** Account role name (e.g., 'deployer', 'admin', 'manager') */
    account: string
    /** Private key (without 0x prefix for consistency) */
    key: string
}

/**
 * Localhost test accounts from Hardhat's default mnemonic.
 * These are safe to commit as they're only for local development.
 */
const accountsLocalhost: Account[] = [
    {
        account: 'deployer',
        key: 'ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80', // account 0 - hh
    },
    {
        account: 'admin',
        key: '59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d', // account 1 - hh
    },
    {
        account: 'manager',
        key: '5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a', // account 2 - hh
    },
    {
        account: 'user',
        key: '7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6', // account 3 - hh
    },
    {
        account: 'account',
        key: '47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a', // account 4 - hh
    },
    {
        account: 'funder',
        key: '8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba', // account 5 - hh
    },
]

/**
 * Default fallback key for testnet when no environment variable is set.
 * Uses the same key as localhost account 0 for convenience in development.
 * WARNING: This should only be used for development/testing purposes.
 */
const defaultTestnetKey = 'ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80' // account 0 - hh

/**
 * Testnet accounts loaded from environment variables.
 * Set these via:
 *   - .env file (for local development)
 *   - Hardhat keystore (for production): npx hardhat keystore set TESTNET_DEPLOYER_KEY
 *   - Environment variables (for CI/CD)
 *
 * Falls back to defaultTestnetKey if not set (for development convenience).
 */
const accountsTestnet: Account[] = [
    {
        account: 'deployer',
        key: process.env.TESTNET_DEPLOYER_KEY || defaultTestnetKey,
    },
    {
        account: 'admin',
        key: process.env.TESTNET_ADMIN_KEY || defaultTestnetKey,
    },
    {
        account: 'manager',
        key: process.env.TESTNET_MANAGER_KEY || defaultTestnetKey,
    },
    {
        account: 'user',
        key: process.env.TESTNET_USER_KEY || defaultTestnetKey,
    },
    {
        account: 'account',
        key: process.env.TESTNET_ACCOUNT_KEY || defaultTestnetKey,
    },
    {
        account: 'funder',
        key: process.env.TESTNET_FUNDER_KEY || defaultTestnetKey,
    },
]

/**
 * Accounts mapping by network type
 */
type Accounts = {
    [key: string]: Account[]
}

/**
 * Exported accounts configuration for use in Hardhat tasks and scripts.
 *
 * Usage in Hardhat V3:
 * ```typescript
 * import { accounts } from './services/config'
 * import { privateKeyToAccount } from 'viem/accounts'
 *
 * const networkType = hre.network.name === 'localhost' ? 'localhost' : 'testnet'
 * const deployerAccount = accounts[networkType].find(a => a.account === 'deployer')
 * const account = privateKeyToAccount(`0x${deployerAccount.key}`)
 * ```
 *
 * Supported network types:
 *   - localhost: Local Hardhat network with deterministic test accounts
 *   - testnet: Test networks (arbitrumSepolia, baseSepolia, etc.)
 *
 * Note: For mainnet deployments, implement additional security measures
 * and consider using Hardhat's keystore or hardware wallet integration.
 */
export const accounts: Accounts = {
    localhost: accountsLocalhost,
    testnet: accountsTestnet,
}

/**
 * Export Account type for use in other modules
 */
export type { Account }

/**
 * Block Explorer API Keys Configuration
 *
 * Etherscan V2 API Key (Universal)
 * --------------------------------
 * As of 2025, Etherscan V2 API keys work across ALL Etherscan-based explorers,
 * so only ETHERSCAN_API_KEY is needed for all networks:
 *
 * Supported Explorers:
 *   - Etherscan (Ethereum mainnet & Sepolia testnet)
 *   - Basescan (Base Sepolia testnet & Base mainnet) ✅
 *   - PolygonScan (Polygon Amoy testnet & Polygon PoS mainnet) ✅
 *   - Arbiscan (Arbitrum Sepolia & Arbitrum One)
 *   - Optimistic Etherscan (OP Sepolia & OP mainnet)
 *   - BscScan (BSC Testnet & BSC mainnet)
 *   - LineaScan (Linea Sepolia & Linea mainnet)
 *
 * Set via:
 *   - .env file (for local development)
 *   - Hardhat keystore (for production): npx hardhat vars set ETHERSCAN_API_KEY
 *   - Environment variables (for CI/CD)
 *
 * Get your key:
 *   - Create account at: https://etherscan.io/myapikey
 *   - One key works for all chains!
 *
 * Empty string fallback allows running scripts without API keys
 * (verification will fail but scripts work).
 */
export const apiKeys = {
    etherscan: process.env.ETHERSCAN_API_KEY || '',
}

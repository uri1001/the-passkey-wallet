// blockchain configuration for Polygon Amoy testnet and mock wallet settings

import {
	NEXT_PUBLIC_CHAIN_ID,
	NEXT_PUBLIC_EXPLORER_URL,
	NEXT_PUBLIC_FACTORY_ADDRESS,
	NEXT_PUBLIC_RPC_URL,
} from './env'

/**
 * blockchain network configuration
 */
export const BLOCKCHAIN_CONFIG = {
	CHAIN_ID: NEXT_PUBLIC_CHAIN_ID as number, // Explicitly typed as number
	RPC_URL: NEXT_PUBLIC_RPC_URL,
	EXPLORER_URL: NEXT_PUBLIC_EXPLORER_URL,
	FACTORY_ADDRESS: NEXT_PUBLIC_FACTORY_ADDRESS,
	CHAIN_NAME: 'Polygon Amoy',
	NATIVE_TOKEN: 'POL', // Polygon migrated from MATIC to POL in 2024
} as const

/**
 * WebAuthn configuration for passkey authentication
 *
 * CRITICAL: RP_ID must match the value used by better-auth during passkey creation
 *
 * Development: 'localhost' (from prysm-server-account/.env:PASSKEY_RP_ID=localhost)
 * Production: 'app.prysm-labs.com' (from prysm-server-account/.env:PASSKEY_RP_ID=app.prysm-labs.com)
 *
 * Mismatch between creation and signing = signature verification ALWAYS fails!
 * The authenticatorData contains SHA-256(rpId), which must match on-chain validation.
 */
export const WEBAUTHN_CONFIG = {
	// Environment-specific RP_ID (MUST match better-auth server configuration)
	RP_ID: process.env.NODE_ENV === 'production' ? 'app.prysm-labs.com' : 'localhost',
	RP_NAME: 'Prysm Labs',
	// Origin must match the client app URL (where passkey signing happens)
	ORIGIN:
		process.env.NODE_ENV === 'production'
			? 'https://app.prysm-labs.com'
			: 'http://localhost:9001',
	TIMEOUT: 60000, // 60 seconds for WebAuthn operations
} as const

/**
 * mock configuration for simulating blockchain operations
 */
export const MOCK_CONFIG = {
	DEPLOYMENT_DELAY: 2000, // ms - simulate contract deployment time
	TRANSACTION_DELAY: 1500, // ms - simulate transaction confirmation time
	INITIAL_BALANCE: '1.5', // MATIC - starting balance for mock wallets
	GAS_ESTIMATE: '3450', // gas units - RIP-7212 P-256 verification cost
} as const

/**
 * RIP-7212 precompiled contract address for P-256 signature verification
 * https://github.com/ethereum/RIPs/blob/master/RIPS/rip-7212.md
 */
export const RIP_7212_PRECOMPILE = '0x0000000000000000000000000000000000000100' as const

/**
 * get explorer URL for transaction or address
 */
export const getExplorerUrl = (hash: string, type: 'tx' | 'address' = 'tx'): string => {
	return `${BLOCKCHAIN_CONFIG.EXPLORER_URL}/${type}/${hash}`
}

/**
 * format chain ID for display
 */
export const formatChainId = (chainId: number): string => {
	return `Chain ID: ${chainId}`
}

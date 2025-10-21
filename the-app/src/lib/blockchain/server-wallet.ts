// SERVER-SIDE ONLY wallet client with private key for gas sponsorship
// NO 'use client' directive - runs on Node.js server only
// NEVER import this file in client-side code!

import { DEPLOYER_ADDRESS } from '@/config/constants'
import { DEPLOYER_PRIVATE_KEY, POLYGON_AMOY_RPC } from '@/config/env'
import { createWalletClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { polygonAmoy } from 'viem/chains'

// Re-export for backward compatibility
export { DEPLOYER_ADDRESS }

/**
 * get server-side wallet client with deployer private key
 * used for gas sponsorship - server pays deployment gas
 *
 * SECURITY: This function MUST only be called from server actions
 * NEVER expose this client or the private key to the browser
 *
 * @returns wallet client with deployer account
 */
export const getServerWalletClient = () => {
	// eslint-disable-next-line no-console
	console.log('🔧 [SERVER-WALLET] Checking environment variables...')
	// eslint-disable-next-line no-console
	console.log('🔧 [SERVER-WALLET] DEPLOYER_PRIVATE_KEY exists?', !!DEPLOYER_PRIVATE_KEY)
	// eslint-disable-next-line no-console
	console.log(
		'🔧 [SERVER-WALLET] DEPLOYER_PRIVATE_KEY first 10 chars:',
		DEPLOYER_PRIVATE_KEY?.substring(0, 10) || 'undefined',
	)
	// eslint-disable-next-line no-console
	console.log('🔧 [SERVER-WALLET] POLYGON_AMOY_RPC:', POLYGON_AMOY_RPC || 'undefined')

	if (!DEPLOYER_PRIVATE_KEY || DEPLOYER_PRIVATE_KEY === '<deployer-private-key>') {
		// eslint-disable-next-line no-console
		console.error('❌ [SERVER-WALLET] DEPLOYER_PRIVATE_KEY not configured!')
		throw new Error(
			'DEPLOYER_PRIVATE_KEY not configured. Please check .env.development file and ensure the environment variable is set.',
		)
	}

	if (!POLYGON_AMOY_RPC) {
		// eslint-disable-next-line no-console
		console.error('❌ [SERVER-WALLET] POLYGON_AMOY_RPC not configured!')
		throw new Error('POLYGON_AMOY_RPC not configured')
	}

	// create account from private key
	// eslint-disable-next-line no-console
	console.log('🔧 [SERVER-WALLET] Creating account from private key...')
	const account = privateKeyToAccount(`0x${DEPLOYER_PRIVATE_KEY}` as `0x${string}`)
	// eslint-disable-next-line no-console
	console.log('✅ [SERVER-WALLET] Account created:', account.address)

	// create wallet client with deployer account
	// eslint-disable-next-line no-console
	console.log('🔧 [SERVER-WALLET] Creating wallet client...')
	const client = createWalletClient({
		account,
		chain: polygonAmoy,
		transport: http(POLYGON_AMOY_RPC),
	})
	// eslint-disable-next-line no-console
	console.log('✅ [SERVER-WALLET] Wallet client created successfully')
	return client
}

/**
 * get deployer account address
 *
 * @returns deployer's Ethereum address
 */
export const getDeployerAddress = (): `0x${string}` => {
	if (!DEPLOYER_PRIVATE_KEY || DEPLOYER_PRIVATE_KEY === '<deployer-private-key>') {
		throw new Error(
			'DEPLOYER_PRIVATE_KEY not configured. Please check .env file and ensure the environment variable is set.',
		)
	}

	const account = privateKeyToAccount(`0x${DEPLOYER_PRIVATE_KEY}` as `0x${string}`)
	return account.address
}

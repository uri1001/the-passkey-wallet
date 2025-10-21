// Simple wallet existence checker for PasskeyWallet contracts

import { publicClient } from './client'

/**
 * Check if a wallet contract is deployed at the given address
 *
 * KISS approach: Check if bytecode exists at address
 * - Deployed contract: bytecode.length > 10 (has code)
 * - Not deployed: bytecode === '0x' or undefined (no code)
 *
 * @param address - Wallet address to check
 * @returns true if wallet is deployed, false otherwise
 */
export const isWalletDeployed = async (address: `0x${string}`): Promise<boolean> => {
	try {
		const code = await publicClient.getBytecode({ address })

		// Check if bytecode exists (deployed contract has code)
		return Boolean(code && code !== '0x' && code.length > 10)
	} catch (error) {
		// If query fails, assume not deployed
		// eslint-disable-next-line no-console
		console.error('Failed to check wallet deployment:', error)
		return false
	}
}

'use client'

// viem wallet client for signing blockchain transactions
// uses browser extension wallets (MetaMask, etc.) for development

import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { createWalletClient, custom } from 'viem'
import { polygonAmoy } from 'viem/chains'

/**
 * check if wallet is available (browser extension)
 */
export const isWalletAvailable = (): boolean => {
	if (typeof window === 'undefined') return false
	return typeof window.ethereum !== 'undefined'
}

/**
 * get wallet client for signing transactions
 * requires user to connect wallet (MetaMask, etc.)
 *
 * @returns wallet client or null if not available
 */
export const getWalletClient = () => {
	if (!isWalletAvailable()) {
		throw new Error('No wallet detected. Please install MetaMask or another Web3 wallet.')
	}

	return createWalletClient({
		chain: polygonAmoy,
		transport: custom(window.ethereum!),
	})
}

/**
 * request wallet connection (MetaMask popup)
 *
 * @returns connected account address
 */
export const connectWallet = async (): Promise<`0x${string}`> => {
	if (!isWalletAvailable()) {
		throw new Error('No wallet detected')
	}

	try {
		const accounts = (await window.ethereum!.request({
			method: 'eth_requestAccounts',
		})) as `0x${string}`[]

		if (accounts.length === 0) {
			throw new Error('No accounts found')
		}

		// verify correct network (Polygon Amoy)
		const chainId = await window.ethereum!.request({ method: 'eth_chainId' })
		const expectedChainId = `0x${BLOCKCHAIN_CONFIG.CHAIN_ID.toString(16)}`

		if (chainId !== expectedChainId) {
			throw new Error(
				`Wrong network. Please switch to ${BLOCKCHAIN_CONFIG.CHAIN_NAME} (Chain ID: ${BLOCKCHAIN_CONFIG.CHAIN_ID})`,
			)
		}

		return accounts[0]
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to connect wallet'
		throw new Error(message)
	}
}

// add ethereum to window for TypeScript
declare global {
	interface Window {
		ethereum?: {
			request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
			on?: (event: string, handler: (...args: unknown[]) => void) => void
			removeListener?: (event: string, handler: (...args: unknown[]) => void) => void
		}
	}
}

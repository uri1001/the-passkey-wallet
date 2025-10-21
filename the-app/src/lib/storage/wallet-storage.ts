// localStorage helpers for wallet persistence
// KISS approach: simple get/set/clear operations

import type { Wallet } from '@/types/wallet'

/**
 * Get localStorage key for user's wallets
 * @param userEmail - User email (unique identifier)
 * @returns localStorage key
 */
const getStorageKey = (userEmail: string): string => `prysm_wallets_${userEmail}`

/**
 * Save user's wallets to localStorage
 * Fast reload without blockchain queries
 *
 * @param wallets - Array of user's wallets
 * @param userEmail - User email
 */
export const saveWallets = (wallets: Wallet[], userEmail: string): void => {
	try {
		const key = getStorageKey(userEmail)
		localStorage.setItem(key, JSON.stringify(wallets))
		// eslint-disable-next-line no-console
		console.log(`💾 [STORAGE] Saved ${wallets.length} wallet(s) for ${userEmail}`)
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('Failed to save wallets to localStorage:', error)
	}
}

/**
 * Load user's wallets from localStorage
 * Returns null if not found or parse error
 *
 * @param userEmail - User email
 * @returns Array of wallets or null
 */
export const loadWallets = (userEmail: string): Wallet[] | null => {
	try {
		const key = getStorageKey(userEmail)
		const data = localStorage.getItem(key)

		if (!data) {
			// eslint-disable-next-line no-console
			console.log('📭 [STORAGE] No cached wallets found')
			return null
		}

		const wallets = JSON.parse(data) as Wallet[]
		// eslint-disable-next-line no-console
		console.log(`📦 [STORAGE] Loaded ${wallets.length} cached wallet(s)`)
		return wallets
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('Failed to load wallets from localStorage:', error)
		return null
	}
}

/**
 * Clear user's wallets from localStorage
 * Call on logout or wallet reset
 *
 * @param userEmail - User email
 */
export const clearWallets = (userEmail: string): void => {
	try {
		const key = getStorageKey(userEmail)
		localStorage.removeItem(key)
		// eslint-disable-next-line no-console
		console.log(`🗑️  [STORAGE] Cleared wallets for ${userEmail}`)
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('Failed to clear wallets from localStorage:', error)
	}
}

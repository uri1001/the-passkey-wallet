'use client'

// custom hook for wallet state management with GAS-SPONSORED deployment
// NOW WITH: Multi-wallet support + Auto-discovery + Persistence
// KISS approach: localStorage cache + blockchain verification

import { publicClient } from '@/lib/blockchain/client'
import { computeWalletAddress } from '@/lib/blockchain/factory'
import { generateSalt } from '@/lib/blockchain/utils'
import { discoverUserWallets } from '@/lib/blockchain/wallet-discovery'
import { loadWallets, saveWallets } from '@/lib/storage/wallet-storage'
import { deployWalletWithGasSponsorship } from '@/server/deploy-wallet'
import type { PasskeyInfo, PublicKeyCoordinates } from '@/types/passkey'
import type { Wallet, WalletState } from '@/types/wallet'
import { useCallback, useEffect, useState } from 'react'
import { formatEther } from 'viem'

/**
 * custom hook for managing wallet state and operations
 * NOW WITH: Multi-wallet support, auto-discovery, and persistence
 *
 * @param passkeys - User's passkeys (for wallet discovery)
 * @param userEmail - User email (for deterministic address calculation)
 * @returns wallet state and methods
 */
export const useWallet = (passkeys: PasskeyInfo[] = [], userEmail?: string) => {
	const [wallets, setWallets] = useState<Wallet[]>([]) // Multi-wallet support
	const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null)
	const [state, setState] = useState<WalletState>('none')
	const [error, setError] = useState<string | null>(null)
	const [discovering, setDiscovering] = useState(false)

	/**
	 * discover wallets on mount (auto-load existing wallets)
	 * KISS: try cache first, then blockchain
	 */
	const discoverWallets = useCallback(async (): Promise<void> => {
		if (!userEmail || passkeys.length === 0) {
			// No email or passkeys = can't discover wallets
			setState('none')
			return
		}

		setDiscovering(true)
		setState('none') // Reset state while discovering

		try {
			// Step 1: Try localStorage first (FAST)
			// eslint-disable-next-line no-console
			console.log('💾 [WALLET] Checking localStorage cache...')
			const cached = loadWallets(userEmail)

			if (cached && cached.length > 0) {
				// eslint-disable-next-line no-console
				console.log(`✅ [WALLET] Found ${cached.length} cached wallet(s)`)
				setWallets(cached)
				setSelectedWallet(cached[0]) // Select first wallet
				setState('active')
				setDiscovering(false)

				// Refresh balances in background (don't block UI)
				refreshAllBalances(cached)
				return
			}

			// Step 2: No cache - discover from blockchain (SLOW)
			// eslint-disable-next-line no-console
			console.log('🔍 [WALLET] No cache found, discovering from blockchain...')
			const discovered = await discoverUserWallets(passkeys, userEmail)

			if (discovered.length > 0) {
				// eslint-disable-next-line no-console
				console.log(`✅ [WALLET] Discovered ${discovered.length} wallet(s)`)
				setWallets(discovered)
				setSelectedWallet(discovered[0]) // Select first
				setState('active')
				saveWallets(discovered, userEmail) // Cache for next time
			} else {
				// eslint-disable-next-line no-console
				console.log('📭 [WALLET] No wallets found')
				setState('none')
			}
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error('❌ [WALLET] Discovery failed:', err)
			setState('none')
		} finally {
			setDiscovering(false)
		}
	}, [userEmail, passkeys])

	/**
	 * refresh balances for all wallets (background update)
	 */
	const refreshAllBalances = async (walletsToRefresh: Wallet[]): Promise<void> => {
		try {
			const updated = await Promise.all(
				walletsToRefresh.map(async w => {
					const balanceWei = await publicClient.getBalance({
						address: w.address as `0x${string}`,
					})
					const balance = formatEther(balanceWei)
					return { ...w, balance }
				}),
			)

			setWallets(updated)

			// Update selected wallet if needed
			setSelectedWallet(prev => {
				if (!prev) return null
				const updatedWallet = updated.find(w => w.address === prev.address)
				return updatedWallet || prev
			})

			// Update cache
			if (userEmail) {
				saveWallets(updated, userEmail)
			}
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error('Failed to refresh balances:', err)
		}
	}

	/**
	 * deploy wallet with gas sponsorship (server pays gas)
	 * NO MetaMask needed - user only needs passkey!
	 *
	 * @param publicKey - P-256 public key coordinates from passkey
	 * @param userEmail - user email for deterministic salt
	 * @param passkeyId - passkey ID (for linking wallet to passkey)
	 * @param passkeyName - passkey name (for display)
	 * @returns deployed wallet or null on error
	 */
	const deploy = async (
		publicKey: PublicKeyCoordinates,
		userEmail: string,
		passkeyId: string,
		passkeyName: string,
	): Promise<Wallet | null> => {
		// eslint-disable-next-line no-console
		console.log('🚀 [CLIENT] Starting wallet deployment...')

		setState('deploying')
		setError(null)

		try {
			// step 1: generate deterministic salt from email
			const salt = generateSalt(userEmail)

			// step 2: compute predicted address
			const predictedAddress = await computeWalletAddress(publicKey, salt)
			// eslint-disable-next-line no-console
			console.log('✅ [CLIENT] Predicted address:', predictedAddress)

			// step 3: call server action - server pays gas!
			const result = await deployWalletWithGasSponsorship(publicKey, userEmail)

			if (!result.success || !result.walletAddress) {
				throw new Error(result.error || 'Deployment failed')
			}

			// step 4: verify address matches prediction
			if (result.walletAddress.toLowerCase() !== predictedAddress.toLowerCase()) {
				throw new Error(
					`Address mismatch! Predicted: ${predictedAddress}, Got: ${result.walletAddress}`,
				)
			}

			// step 5: fetch initial balance
			const balanceWei = await publicClient.getBalance({
				address: result.walletAddress,
			})
			const balance = formatEther(balanceWei)

			// step 6: create wallet object
			const newWallet: Wallet = {
				address: result.walletAddress,
				balance,
				deployed: true,
				deploymentTx: result.txHash,
				gasUsed: result.gasUsed,
				publicKey,
				passkeyId, // Link to passkey
				passkeyName, // Display name
			}

			// step 7: add to wallets array
			const updatedWallets = [...wallets, newWallet]
			setWallets(updatedWallets)
			setSelectedWallet(newWallet)
			setState('active')

			// step 8: save to localStorage
			saveWallets(updatedWallets, userEmail)

			// eslint-disable-next-line no-console
			console.log('🎉 [CLIENT] Wallet deployment complete!')
			return newWallet
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error('❌ [CLIENT] Deployment error:', err)
			setState('error')
			const message = err instanceof Error ? err.message : 'Deployment failed'
			setError(message)
			return null
		}
	}

	/**
	 * select a different wallet
	 */
	const selectWallet = (address: string): void => {
		const wallet = wallets.find(w => w.address === address)
		if (wallet) {
			setSelectedWallet(wallet)
		}
	}

	/**
	 * refresh balance for selected wallet
	 */
	const refreshBalance = async (): Promise<void> => {
		if (!selectedWallet?.address) return

		try {
			const balanceWei = await publicClient.getBalance({
				address: selectedWallet.address as `0x${string}`,
			})
			const balance = formatEther(balanceWei)

			// Update in wallets array
			const updatedWallets = wallets.map(w =>
				w.address === selectedWallet.address ? { ...w, balance } : w,
			)

			setWallets(updatedWallets)
			setSelectedWallet(prev => (prev ? { ...prev, balance } : null))

			// Update cache
			if (userEmail) {
				saveWallets(updatedWallets, userEmail)
			}
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error('Failed to refresh balance:', err)
		}
	}

	// Auto-discover wallets on mount or when passkeys/email change
	useEffect(() => {
		void discoverWallets()
	}, [discoverWallets])

	return {
		wallet: selectedWallet, // Currently selected wallet (backward compatible)
		wallets, // All user wallets (multi-wallet support)
		state,
		error,
		discovering,
		deploy,
		selectWallet,
		refreshBalance,
		rediscoverWallets: discoverWallets, // Manual refresh
	}
}

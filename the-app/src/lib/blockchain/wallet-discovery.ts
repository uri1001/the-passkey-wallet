// Wallet discovery: find all deployed PasskeyWallet contracts for a user
// KISS approach: compute deterministic addresses and check if deployed

import type { PasskeyInfo } from '@/types/passkey'
import type { Wallet } from '@/types/wallet'
import { formatEther } from 'viem'
import { publicClient } from './client'
import { computeWalletAddress } from './factory'
import { generateSalt } from './utils'
import { isWalletDeployed } from './wallet-checker'

/**
 * Discover all deployed wallets for a user
 *
 * KISS approach:
 * 1. Loop through all user passkeys
 * 2. Compute deterministic wallet address (CREATE2)
 * 3. Check if wallet exists on-chain (bytecode check)
 * 4. If exists: fetch balance and add to list
 *
 * @param passkeys - User's passkeys (with public key coordinates)
 * @param userEmail - User email for salt generation
 * @returns Array of deployed wallets
 */
export const discoverUserWallets = async (
	passkeys: PasskeyInfo[],
	userEmail: string,
): Promise<Wallet[]> => {
	const wallets: Wallet[] = []

	// eslint-disable-next-line no-console
	console.log('🔍 [DISCOVERY] Starting wallet discovery...')
	// eslint-disable-next-line no-console
	console.log('📝 [DISCOVERY] User email:', userEmail)
	// eslint-disable-next-line no-console
	console.log('🔑 [DISCOVERY] Passkeys to check:', passkeys.length)

	// Generate salt once (same for all wallets of this user)
	const salt = generateSalt(userEmail)
	// eslint-disable-next-line no-console
	console.log('🧂 [DISCOVERY] Salt:', salt)

	// Check each passkey for deployed wallet
	for (const passkey of passkeys) {
		// Skip passkeys without coordinates
		if (!passkey.coordinates) {
			// eslint-disable-next-line no-console
			console.log(`⚠️  [DISCOVERY] Skipping passkey ${passkey.id} (no coordinates)`)
			continue
		}

		try {
			// Compute deterministic wallet address
			const address = await computeWalletAddress(passkey.coordinates, salt)
			// eslint-disable-next-line no-console
			console.log(`📍 [DISCOVERY] Passkey ${passkey.name}: checking ${address}`)

			// Check if wallet is deployed on-chain
			const deployed = await isWalletDeployed(address)

			if (deployed) {
				// eslint-disable-next-line no-console
				console.log(`✅ [DISCOVERY] Wallet found at ${address}`)

				// Fetch current balance
				const balanceWei = await publicClient.getBalance({ address })
				const balance = formatEther(balanceWei)

				wallets.push({
					address,
					balance,
					deployed: true,
					publicKey: passkey.coordinates,
					passkeyId: passkey.id,
					passkeyName: passkey.name,
				})
			} else {
				// eslint-disable-next-line no-console
				console.log(`ℹ️  [DISCOVERY] No wallet at ${address} (not deployed)`)
			}
		} catch (error) {
			// eslint-disable-next-line no-console
			console.error(`❌ [DISCOVERY] Error checking passkey ${passkey.id}:`, error)
			// Continue with next passkey (don't fail entire discovery)
		}
	}

	// eslint-disable-next-line no-console
	console.log(`🎉 [DISCOVERY] Discovery complete! Found ${wallets.length} wallet(s)`)
	return wallets
}

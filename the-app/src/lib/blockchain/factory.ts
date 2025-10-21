'use client'

// factory contract interactions - client-side read-only operations
// Deployment now handled by server action (gas sponsorship)

import { CONTRACTS, PASSKEY_FACTORY_ABI } from '@/config/contracts'
import type { PublicKeyCoordinates } from '@/types/passkey'
import { publicClient } from './client'

// Re-export generateSalt from shared utils for convenience
export { generateSalt } from './utils'

/**
 * compute wallet address before deployment
 * uses factory.computeAddress() with CREATE2
 *
 * @param publicKey - P-256 public key coordinates
 * @param salt - deterministic salt (from user email)
 * @returns predicted wallet address
 */
export const computeWalletAddress = async (
	publicKey: PublicKeyCoordinates,
	salt: `0x${string}`,
): Promise<`0x${string}`> => {
	try {
		// convert hex strings to bigint
		const publicKeyX = BigInt(publicKey.x)
		const publicKeyY = BigInt(publicKey.y)

		// call factory.computeAddress()
		const address = await publicClient.readContract({
			address: CONTRACTS.FACTORY,
			abi: PASSKEY_FACTORY_ABI,
			functionName: 'computeAddress',
			args: [publicKeyX, publicKeyY, salt],
		})

		return address
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to compute address'
		throw new Error(`computeWalletAddress failed: ${message}`)
	}
}

/**
 * format public key coordinates for display
 */
export const formatPublicKey = (publicKey: PublicKeyCoordinates): string => {
	return `x: ${publicKey.x.slice(0, 10)}...\ny: ${publicKey.y.slice(0, 10)}...`
}

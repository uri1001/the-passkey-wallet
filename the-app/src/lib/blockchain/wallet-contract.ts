'use client'

// wallet contract interactions - client-side read-only operations

import { PASSKEY_WALLET_ABI } from '@/config/contracts'
import { publicClient } from './client'

/**
 * get wallet nonce (for transaction signing)
 *
 * @param walletAddress - wallet contract address
 * @returns current nonce
 */
export const getWalletNonce = async (walletAddress: `0x${string}`): Promise<bigint> => {
	try {
		const nonce = await publicClient.readContract({
			address: walletAddress,
			abi: PASSKEY_WALLET_ABI,
			functionName: 'nonce',
		})

		return nonce
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to get nonce'
		throw new Error(`getWalletNonce failed: ${message}`)
	}
}

/**
 * verify wallet public key matches passkey
 *
 * @param walletAddress - wallet contract address
 * @param expectedX - expected public key X coordinate
 * @param expectedY - expected public key Y coordinate
 * @returns true if public key matches
 */
export const verifyWalletPublicKey = async (
	walletAddress: `0x${string}`,
	expectedX: bigint,
	expectedY: bigint,
): Promise<boolean> => {
	try {
		const [publicKeyX, publicKeyY] = await Promise.all([
			publicClient.readContract({
				address: walletAddress,
				abi: PASSKEY_WALLET_ABI,
				functionName: 'publicKeyX',
			}),
			publicClient.readContract({
				address: walletAddress,
				abi: PASSKEY_WALLET_ABI,
				functionName: 'publicKeyY',
			}),
		])

		return publicKeyX === expectedX && publicKeyY === expectedY
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Verification failed'
		throw new Error(`verifyWalletPublicKey failed: ${message}`)
	}
}

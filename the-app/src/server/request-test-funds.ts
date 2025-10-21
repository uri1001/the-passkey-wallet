'use server'

// Server action for test fund requests with rate limiting
// Helps users test wallet functionality without external faucet

import { publicClient } from '@/lib/blockchain/client'
import { getServerWalletClient } from '@/lib/blockchain/server-wallet'
import { parseEther } from 'viem'

/**
 * fund request result
 */
export interface FundRequestResult {
	success: boolean
	txHash?: `0x${string}`
	newBalance?: string
	error?: string
	cooldownSeconds?: number
}

/**
 * in-memory rate limiting (simple KISS approach)
 * tracks last request timestamp per user email
 */
const fundingRequests = new Map<string, number>()

const COOLDOWN_MS = 60000 // 60 seconds
const FUNDING_AMOUNT = '0.05' // POL

/**
 * check if user can request funds (rate limiting)
 *
 * @param userEmail - user email for tracking
 * @returns true if allowed, false if in cooldown
 */
const canRequestFunds = (userEmail: string): { allowed: boolean; remainingSeconds: number } => {
	const lastRequest = fundingRequests.get(userEmail)

	if (!lastRequest) {
		return { allowed: true, remainingSeconds: 0 }
	}

	const elapsed = Date.now() - lastRequest
	const remaining = COOLDOWN_MS - elapsed

	if (remaining <= 0) {
		return { allowed: true, remainingSeconds: 0 }
	}

	return {
		allowed: false,
		remainingSeconds: Math.ceil(remaining / 1000),
	}
}

/**
 * request test funds for wallet (server sends POL)
 * rate limited: 60 seconds cooldown per user
 *
 * @param walletAddress - user's wallet address
 * @param userEmail - user email for rate limiting
 * @returns fund request result
 */
export const requestTestFunds = async (
	walletAddress: `0x${string}`,
	userEmail: string,
): Promise<FundRequestResult> => {
	try {
		// step 1: check rate limiting
		const { allowed, remainingSeconds } = canRequestFunds(userEmail)

		if (!allowed) {
			return {
				success: false,
				error: `Please wait ${remainingSeconds} seconds before requesting more funds`,
				cooldownSeconds: remainingSeconds,
			}
		}

		// step 2: get server wallet client
		const walletClient = getServerWalletClient()

		// step 3: send POL to user wallet
		const txHash = await walletClient.sendTransaction({
			to: walletAddress,
			value: parseEther(FUNDING_AMOUNT),
		})

		// step 4: wait for confirmation
		await publicClient.waitForTransactionReceipt({
			hash: txHash,
		})

		// step 5: record request timestamp (rate limiting)
		fundingRequests.set(userEmail, Date.now())

		// step 6: get new balance
		const balanceWei = await publicClient.getBalance({
			address: walletAddress,
		})

		const newBalance = (Number(balanceWei) / 1e18).toFixed(4)

		return {
			success: true,
			txHash,
			newBalance,
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Fund request failed'
		return {
			success: false,
			error: `Failed to send test funds: ${message}`,
		}
	}
}

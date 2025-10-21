'use client'

// custom hook for transaction operations with REAL blockchain execution

import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { authClient } from '@/lib/auth-client'
import { publicClient } from '@/lib/blockchain/client'
import { PasskeySigner, signWithPasskey } from '@/lib/blockchain/passkey-signer'
import { getWalletNonce } from '@/lib/blockchain/wallet-contract'
import { formatWebAuthnAuth } from '@/lib/blockchain/webauthn-formatter'
import { executeTransactionWithGasSponsorship } from '@/server/execute-transaction'
import type { Transaction, TransactionFormData } from '@/types/transaction'
import { useCallback, useEffect, useState } from 'react'
import { formatEther, parseEther } from 'viem'

/**
 * transaction result with signature details and execution metadata
 */
export interface TransactionResult {
	success: boolean
	txHash?: `0x${string}`
	signature?: {
		r: string
		s: string
		messageHash: string
	}
	gasUsed?: string // Gas consumed by transaction execution
	blockNumber?: string // Block number where transaction was confirmed
	nonce?: string // Nonce used (for replay protection visibility)
	deadline?: number // Unix timestamp when transaction expires
	gasLimit?: string // Gas limit for execution (0 = forward all)
	error?: string
}

/**
 * custom hook for managing transaction operations
 * NOW WITH REAL WEBAUTHN SIGNING AND BLOCKCHAIN EXECUTION
 *
 * @param walletAddress - wallet contract address
 * @returns transaction state and methods
 */
export const useTransactions = (walletAddress?: string) => {
	const [transactions, setTransactions] = useState<Transaction[]>([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)

	/**
	 * load transaction history from blockchain events
	 */
	const loadTransactions = useCallback(async (): Promise<void> => {
		if (!walletAddress) {
			// eslint-disable-next-line no-console
			console.log('⏭️  [TRANSACTIONS] No wallet address, skipping transaction load')
			return
		}

		// eslint-disable-next-line no-console
		console.log('🔍 [TRANSACTIONS] Loading transaction history for wallet:', walletAddress)

		setLoading(true)
		setError(null)

		try {
			// Get current block number to calculate safe query range
			const currentBlock = await publicClient.getBlockNumber()

			// KISS: Query last 1M blocks (~23 days on Polygon Amoy)
			// This avoids timeout from querying entire blockchain history
			const fromBlock =
				currentBlock > BigInt(1000000) ? currentBlock - BigInt(1000000) : BigInt(0)

			// eslint-disable-next-line no-console
			console.log(
				`📡 [TRANSACTIONS] Querying TransactionExecuted events from block ${fromBlock} to ${currentBlock}`,
			)

			// query TransactionExecuted events from wallet contract
			const logs = await publicClient.getLogs({
				address: walletAddress as `0x${string}`,
				event: {
					type: 'event',
					name: 'TransactionExecuted',
					inputs: [
						{ name: 'to', type: 'address', indexed: true },
						{ name: 'value', type: 'uint256', indexed: false },
						{ name: 'data', type: 'bytes', indexed: false },
						{ name: 'nonce', type: 'uint256', indexed: false },
					],
				},
				fromBlock,
				toBlock: 'latest',
			})

			// eslint-disable-next-line no-console
			console.log(`✅ [TRANSACTIONS] Found ${logs.length} TransactionExecuted event(s)`)

			// parse logs into transactions
			const parsedTxs: Transaction[] = logs
				.filter(log => log.args?.to && log.args?.value !== undefined)
				.map(log => ({
					id: log.transactionHash,
					type: 'send' as const,
					from: walletAddress,
					to: log.args.to as string,
					amount: formatEther(log.args.value as bigint),
					status: 'confirmed' as const,
					timestamp: Date.now(), // TODO: fetch block timestamp
					txHash: log.transactionHash,
				}))

			setTransactions(parsedTxs)
			// eslint-disable-next-line no-console
			console.log(`💾 [TRANSACTIONS] Loaded ${parsedTxs.length} transaction(s) into state`)
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to load transactions'
			// eslint-disable-next-line no-console
			console.error('❌ [TRANSACTIONS] Failed to load transactions:', err)
			setError(message)
		} finally {
			setLoading(false)
		}
	}, [walletAddress])

	/**
	 * send transaction with WebAuthn signature (REAL EXECUTION)
	 * Updated for PasskeyWallet7212 contract with gasLimit and deadline
	 *
	 * @param formData - transaction details from form
	 * @returns transaction result with signature details
	 */
	const sendTransaction = async (formData: TransactionFormData): Promise<TransactionResult> => {
		if (!walletAddress) {
			return { success: false, error: 'No wallet address' }
		}

		setError(null)

		try {
			// step 1: get user's passkey credential ID
			const { data: passkeys } = await authClient.passkey.listUserPasskeys()

			if (!passkeys || passkeys.length === 0) {
				return {
					success: false,
					error: 'No passkey available for signing. Please add a passkey first.',
				}
			}

			const credentialId = passkeys[0].credentialID

			// step 2: get wallet nonce
			const nonce = await getWalletNonce(walletAddress as `0x${string}`)

			// step 3: calculate deadline (1 hour from now, matching demo-passkey.ts line 389)
			const deadline = Math.floor(Date.now() / 1000) + 3600

			// step 4: set gasLimit (0 = forward all gas, matching demo-passkey.ts line 402)
			const gasLimit = BigInt(0)

			// step 5: create EIP-191 message hash with NEW parameters
			// CRITICAL: Must include gasLimit and deadline to match contract hash!
			const messageHash = PasskeySigner.createTransactionHash(
				walletAddress as `0x${string}`,
				formData.to as `0x${string}`,
				parseEther(formData.amount),
				'0x', // no data for simple transfer
				gasLimit,
				deadline,
				nonce,
				BLOCKCHAIN_CONFIG.CHAIN_ID,
			)

			// step 6: sign with WebAuthn passkey (triggers Touch ID/Face ID!)
			const assertion = await signWithPasskey(credentialId, messageHash)

			// step 7: format WebAuthnAuth struct
			const webAuthnAuth = formatWebAuthnAuth(assertion, messageHash)

			// step 8: execute transaction via server action with NEW parameters
			const result = await executeTransactionWithGasSponsorship(
				walletAddress as `0x${string}`,
				formData.to as `0x${string}`,
				parseEther(formData.amount).toString(),
				'0x',
				gasLimit.toString(),
				deadline,
				webAuthnAuth,
			)

			if (!result.success || !result.txHash) {
				return { success: false, error: result.error || 'Transaction failed' }
			}

			// step 7: add to transaction history
			const signatureForHistory = {
				r: `0x${webAuthnAuth.r.toString(16)}`,
				s: `0x${webAuthnAuth.s.toString(16)}`,
				messageHash,
			}

			const newTx: Transaction = {
				id: result.txHash,
				type: 'send',
				from: walletAddress,
				to: formData.to,
				amount: formData.amount,
				status: 'confirmed',
				timestamp: Date.now(),
				txHash: result.txHash,
				signature: signatureForHistory,
			}

			setTransactions(prev => [newTx, ...prev])

			// Return full transaction data for UI display (inspector messages)
			return {
				success: true,
				txHash: result.txHash,
				signature: signatureForHistory,
				gasUsed: result.gasUsed, // Gas consumed by execution
				blockNumber: result.blockNumber, // Block where tx was confirmed
				nonce: nonce.toString(), // Nonce used (replay protection)
				deadline, // Expiration timestamp
				gasLimit: gasLimit.toString(), // Gas limit (0 = forward all)
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Transaction failed'
			setError(message)
			return { success: false, error: message }
		}
	}

	// auto-load transactions when wallet address changes
	useEffect(() => {
		void loadTransactions()
	}, [loadTransactions])

	return {
		transactions,
		loading,
		error,
		sendTransaction,
		refreshTransactions: loadTransactions,
	}
}

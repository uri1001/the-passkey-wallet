'use server'

// Server action for gas-sponsored transaction execution
// Server pays gas for wallet.execute() - user only signs with passkey!

import { PASSKEY_WALLET_ABI } from '@/config/contracts'
import { publicClient } from '@/lib/blockchain/client'
import { getServerWalletClient } from '@/lib/blockchain/server-wallet'
import type { WebAuthnAuth } from '@/types/contracts'
import { encodeAbiParameters, parseAbiParameters } from 'viem'

/**
 * transaction execution result returned to client
 */
export interface TransactionExecutionResult {
	success: boolean
	txHash?: `0x${string}`
	gasUsed?: string
	blockNumber?: string
	error?: string
}

/**
 * execute transaction with gas sponsorship (server pays gas)
 *
 * SECURITY: This is a server action - user provides signature, server pays gas
 * User has already signed with passkey - we just submit the transaction
 *
 * CRITICAL: Updated for PasskeyWallet7212 contract
 * New signature: execute(to, value, data, gasLimit, deadline, webAuthnSignature)
 *
 * @param walletAddress - PasskeyWallet7212 contract address
 * @param to - recipient address
 * @param value - amount in wei (bigint as string)
 * @param data - transaction data (hex string)
 * @param gasLimit - maximum gas for execution (0 = forward all)
 * @param deadline - Unix timestamp after which transaction is invalid
 * @param webAuthnAuth - WebAuthn signature from user's passkey
 * @returns transaction execution result
 */
export const executeTransactionWithGasSponsorship = async (
	walletAddress: `0x${string}`,
	to: `0x${string}`,
	value: string,
	data: `0x${string}`,
	gasLimit: string,
	deadline: number,
	webAuthnAuth: WebAuthnAuth,
): Promise<TransactionExecutionResult> => {
	try {
		// step 1: get server wallet client (pays gas)
		const walletClient = getServerWalletClient()

		// step 2: encode WebAuthnAuth struct as bytes
		const webAuthnSignature = encodeAbiParameters(
			parseAbiParameters(
				'(bytes authenticatorData, string clientDataJSON, uint256 challengeLocation, uint256 responseTypeLocation, uint256 r, uint256 s)',
			),
			[
				{
					authenticatorData: webAuthnAuth.authenticatorData,
					clientDataJSON: webAuthnAuth.clientDataJSON,
					challengeLocation: webAuthnAuth.challengeLocation,
					responseTypeLocation: webAuthnAuth.responseTypeLocation,
					r: webAuthnAuth.r,
					s: webAuthnAuth.s,
				},
			],
		)

		// step 3: call wallet.execute() with NEW signature (server pays gas)
		// CRITICAL: PasskeyWallet7212 requires gasLimit and deadline!
		const txHash = await walletClient.writeContract({
			address: walletAddress,
			abi: PASSKEY_WALLET_ABI,
			functionName: 'execute',
			args: [to, BigInt(value), data, BigInt(gasLimit), BigInt(deadline), webAuthnSignature],
		})

		// step 4: wait for confirmation
		const receipt = await publicClient.waitForTransactionReceipt({
			hash: txHash,
		})

		return {
			success: true,
			txHash,
			gasUsed: receipt.gasUsed.toString(),
			blockNumber: receipt.blockNumber.toString(),
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Execution failed'

		// check for signature verification failure
		if (message.includes('Invalid signature')) {
			return {
				success: false,
				error: 'Signature verification failed. The passkey signature did not match the wallet public key.',
			}
		}

		// check for transaction revert
		if (message.includes('revert') || message.includes('execution reverted')) {
			return {
				success: false,
				error: `Transaction reverted: ${message}`,
			}
		}

		return {
			success: false,
			error: `Transaction execution failed: ${message}`,
		}
	}
}

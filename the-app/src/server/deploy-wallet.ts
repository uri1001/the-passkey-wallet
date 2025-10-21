'use server'

// Server action for gas-sponsored wallet deployment
// Server pays deployment gas - no MetaMask needed!

import { CONTRACTS, PASSKEY_FACTORY_ABI } from '@/config/contracts'
import { publicClient } from '@/lib/blockchain/client'
import { getServerWalletClient } from '@/lib/blockchain/server-wallet'
import { generateSalt } from '@/lib/blockchain/utils'
import type { PublicKeyCoordinates } from '@/types/passkey'
import { keccak256, toBytes } from 'viem'

/**
 * deployment result returned to client
 */
export interface GasSponsoredDeploymentResult {
	success: boolean
	walletAddress?: `0x${string}`
	txHash?: `0x${string}`
	gasUsed?: string
	error?: string
}

/**
 * deploy wallet with gas sponsorship (server pays gas)
 *
 * SECURITY: This is a server action - private key never exposed to client
 * Client sends: publicKey, userEmail
 * Server deploys wallet and pays gas from deployer account
 *
 * @param publicKey - P-256 public key coordinates from user's passkey
 * @param userEmail - user email for deterministic salt
 * @returns deployment result with wallet address and tx hash
 */
export const deployWalletWithGasSponsorship = async (
	publicKey: PublicKeyCoordinates,
	userEmail: string,
): Promise<GasSponsoredDeploymentResult> => {
	// eslint-disable-next-line no-console
	console.log('🚀 [SERVER] deployWalletWithGasSponsorship called')
	// eslint-disable-next-line no-console
	console.log('📝 [SERVER] Public key X:', publicKey?.x?.substring(0, 20) + '...')
	// eslint-disable-next-line no-console
	console.log('📝 [SERVER] Public key Y:', publicKey?.y?.substring(0, 20) + '...')
	// eslint-disable-next-line no-console
	console.log('📝 [SERVER] User email:', userEmail)

	try {
		// step 0: validate inputs
		if (!publicKey?.x || !publicKey?.y) {
			// eslint-disable-next-line no-console
			console.error('❌ [SERVER] Invalid public key coordinates')
			return {
				success: false,
				error: 'Invalid public key coordinates',
			}
		}

		if (!userEmail) {
			// eslint-disable-next-line no-console
			console.error('❌ [SERVER] User email is required')
			return {
				success: false,
				error: 'User email is required for deterministic wallet address',
			}
		}

		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Input validation passed')

		// step 1: get server wallet client (has private key)
		// eslint-disable-next-line no-console
		console.log('🔑 [SERVER] Getting server wallet client...')
		const walletClient = getServerWalletClient()
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Server wallet client created')

		// step 2: generate deterministic salt from email
		// eslint-disable-next-line no-console
		console.log('🧂 [SERVER] Generating salt from email...')
		const salt = generateSalt(userEmail)
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Salt generated:', salt)

		// step 3: convert public key to bigint
		// eslint-disable-next-line no-console
		console.log('🔢 [SERVER] Converting public key to bigint...')
		const publicKeyX = BigInt(publicKey.x)
		const publicKeyY = BigInt(publicKey.y)
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Public key converted')

		// step 4: deploy wallet via factory (server pays gas)
		// eslint-disable-next-line no-console
		console.log('🏭 [SERVER] Calling factory.createWallet()...')
		// eslint-disable-next-line no-console
		console.log('📍 [SERVER] Factory address:', CONTRACTS.FACTORY)
		const txHash = await walletClient.writeContract({
			address: CONTRACTS.FACTORY,
			abi: PASSKEY_FACTORY_ABI,
			functionName: 'createWallet',
			args: [publicKeyX, publicKeyY, salt],
		})
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Transaction sent! Hash:', txHash)

		// step 5: wait for transaction confirmation
		// eslint-disable-next-line no-console
		console.log('⏳ [SERVER] Waiting for transaction confirmation...')
		const receipt = await publicClient.waitForTransactionReceipt({
			hash: txHash,
		})
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Transaction confirmed! Block:', receipt.blockNumber)

		// step 6: parse WalletCreated event to get deployed address
		// eslint-disable-next-line no-console
		console.log('🔍 [SERVER] Parsing WalletCreated event...')
		// eslint-disable-next-line no-console
		console.log('📋 [SERVER] Receipt logs count:', receipt.logs.length)
		const walletCreatedLog = receipt.logs.find(
			log =>
				log.topics[0] ===
				keccak256(toBytes('WalletCreated(address,uint256,uint256,address)')),
		)

		if (!walletCreatedLog || !walletCreatedLog.topics[1]) {
			// eslint-disable-next-line no-console
			console.error('❌ [SERVER] WalletCreated event not found in receipt')
			return {
				success: false,
				error: 'WalletCreated event not found in transaction receipt',
			}
		}

		// step 7: extract wallet address from indexed parameter
		const walletAddress = `0x${walletCreatedLog.topics[1].slice(-40)}` as `0x${string}`
		// eslint-disable-next-line no-console
		console.log('✅ [SERVER] Wallet deployed at:', walletAddress)
		// eslint-disable-next-line no-console
		console.log('⛽ [SERVER] Gas used:', receipt.gasUsed.toString())

		// eslint-disable-next-line no-console
		console.log('🎉 [SERVER] Deployment successful!')
		return {
			success: true,
			walletAddress,
			txHash,
			gasUsed: receipt.gasUsed.toString(),
		}
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('❌ [SERVER] Deployment failed with error:')
		// eslint-disable-next-line no-console
		console.error(error)
		const message = error instanceof Error ? error.message : 'Deployment failed'
		// eslint-disable-next-line no-console
		console.error('❌ [SERVER] Error message:', message)
		return {
			success: false,
			error: message,
		}
	}
}

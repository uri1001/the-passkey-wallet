// blockchain-related types for cryptographic inspector and on-chain data

import type { PublicKeyCoordinates } from './passkey'

/**
 * blockchain message for cryptographic inspector UI
 * displays cryptographic operations (public key extraction, signing, etc.)
 */
export interface BlockchainMessage {
	title: string
	description: string
	data: Record<string, unknown>
	timestamp: number
}

/**
 * signature data with public key for verification
 */
export interface SignatureData {
	r: string
	s: string
	messageHash: string
	publicKey: PublicKeyCoordinates
}

/**
 * on-chain wallet data
 */
export interface OnChainData {
	walletAddress: string
	publicKey: PublicKeyCoordinates
	deploymentTx: string
	chainId: number
	explorerUrl: string
}

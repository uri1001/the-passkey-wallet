// wallet-related types for passkey wallet application

import type { PublicKeyCoordinates } from './passkey'

/**
 * wallet state for UI rendering
 */
export type WalletState = 'none' | 'deploying' | 'active' | 'error'

/**
 * wallet information
 */
export interface Wallet {
	address: string
	balance: string
	deployed: boolean
	deploymentTx?: string
	gasUsed?: string // Gas consumed during deployment (for UI display)
	publicKey?: PublicKeyCoordinates
	passkeyId?: string // Link to passkey used for this wallet
	passkeyName?: string // Display name of passkey (e.g., "MacBook Pro Touch ID")
}

/**
 * deployment status returned from wallet deployment action
 */
export interface DeploymentStatus {
	status: WalletState
	message: string
	txHash?: string
	address?: string
}

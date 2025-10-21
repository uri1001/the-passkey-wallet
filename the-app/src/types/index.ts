// shared TypeScript type definitions

export type User = {
	id: string
	name: string
	email: string
	createdAt?: Date
	updatedAt?: Date
}

export type Session = {
	user: User
	session: {
		id: string
		userId: string
		expiresAt: Date
		token: string
	}
}

export type ApiResponse<T> = {
	data: T
	error?: string
}

// passkey wallet types
export type { BlockchainMessage, OnChainData, SignatureData } from './blockchain'
export type { PasskeyCredential, PasskeyInfo, PublicKeyCoordinates } from './passkey'
export type {
	Transaction,
	TransactionFormData,
	TransactionSignature,
	TransactionStatus,
	TransactionType,
} from './transaction'
export type { DeploymentStatus, Wallet, WalletState } from './wallet'

// transaction-related types for passkey wallet application

/**
 * transaction status
 */
export type TransactionStatus = 'pending' | 'confirmed' | 'failed'

/**
 * transaction type
 */
export type TransactionType = 'send' | 'receive' | 'deploy'

/**
 * transaction data
 */
export interface Transaction {
	id: string
	type: TransactionType
	from: string
	to: string
	amount: string
	status: TransactionStatus
	timestamp: number
	txHash: string
	signature?: TransactionSignature
}

/**
 * WebAuthn signature data (r, s) for P-256
 */
export interface TransactionSignature {
	r: string // 0x-prefixed hex
	s: string // 0x-prefixed hex
	messageHash: string
}

/**
 * transaction form input data
 */
export interface TransactionFormData {
	to: string
	amount: string
}

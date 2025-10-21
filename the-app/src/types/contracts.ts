// contract-specific types for PasskeyWallet system

/**
 * WebAuthnAuth struct matching PasskeyWallet.sol
 */
export interface WebAuthnAuth {
	authenticatorData: `0x${string}`
	clientDataJSON: string
	challengeLocation: bigint
	responseTypeLocation: bigint
	r: bigint
	s: bigint
}

/**
 * factory contract events
 */
export interface WalletCreatedEvent {
	wallet: `0x${string}`
	publicKeyX: bigint
	publicKeyY: bigint
	creator: `0x${string}`
}

/**
 * wallet contract events
 */
export interface TransactionExecutedEvent {
	to: `0x${string}`
	value: bigint
	data: `0x${string}`
	nonce: bigint
}

/**
 * wallet deployment result
 */
export interface WalletDeploymentResult {
	address: `0x${string}`
	txHash: `0x${string}`
	blockNumber: bigint
	gasUsed: bigint
}

/**
 * transaction execution result
 */
export interface TransactionExecutionResult {
	success: boolean
	txHash?: `0x${string}`
	receipt?: {
		blockNumber: bigint
		gasUsed: bigint
		effectiveGasPrice: bigint
	}
	error?: string
}

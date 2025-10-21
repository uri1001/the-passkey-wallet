// Contract ABIs and addresses for PasskeyWallet7212 system
// ABIs extracted from idx-contracts-studio/artifacts (RIP-7212 version)

import { NEXT_PUBLIC_FACTORY_ADDRESS } from './env'

/**
 * PasskeyFactory7212 ABI - Full interface for wallet creation
 * Source: PasskeyFactory7212.sol (RIP-7212 version)
 */
export const PASSKEY_FACTORY_ABI = [
	{
		type: 'error',
		name: 'InvalidPublicKey',
		inputs: [],
	},
	{
		type: 'error',
		name: 'WalletAlreadyExists',
		inputs: [{ name: 'existingWallet', type: 'address' }],
	},
	{
		type: 'event',
		name: 'WalletCreated',
		inputs: [
			{ name: 'wallet', type: 'address', indexed: true },
			{ name: 'publicKeyX', type: 'uint256', indexed: false },
			{ name: 'publicKeyY', type: 'uint256', indexed: false },
			{ name: 'creator', type: 'address', indexed: true },
		],
	},
	{
		type: 'function',
		name: 'createWallet',
		inputs: [
			{ name: 'publicKeyX', type: 'uint256' },
			{ name: 'publicKeyY', type: 'uint256' },
			{ name: 'salt', type: 'bytes32' },
		],
		outputs: [{ name: 'wallet', type: 'address' }],
		stateMutability: 'nonpayable',
	},
	{
		type: 'function',
		name: 'computeAddress',
		inputs: [
			{ name: 'publicKeyX', type: 'uint256' },
			{ name: 'publicKeyY', type: 'uint256' },
			{ name: 'salt', type: 'bytes32' },
		],
		outputs: [{ name: '', type: 'address' }],
		stateMutability: 'view',
	},
] as const

/**
 * PasskeyWallet7212 ABI - Full interface for transaction execution
 * Source: PasskeyWallet7212.sol (RIP-7212 version)
 *
 * CRITICAL: execute() function signature changed!
 * Old: execute(to, value, data, webAuthnSignature)
 * New: execute(to, value, data, gasLimit, deadline, webAuthnSignature)
 */
export const PASSKEY_WALLET_ABI = [
	{
		type: 'constructor',
		inputs: [
			{ name: '_x', type: 'uint256' },
			{ name: '_y', type: 'uint256' },
		],
		stateMutability: 'nonpayable',
	},
	{
		type: 'error',
		name: 'InsufficientGasLimit',
		inputs: [
			{ name: 'required', type: 'uint256' },
			{ name: 'provided', type: 'uint256' },
		],
	},
	{
		type: 'error',
		name: 'InvalidPublicKey',
		inputs: [],
	},
	{
		type: 'error',
		name: 'InvalidSignature',
		inputs: [],
	},
	{
		type: 'error',
		name: 'TransactionExpired',
		inputs: [
			{ name: 'deadline', type: 'uint256' },
			{ name: 'currentTime', type: 'uint256' },
		],
	},
	{
		type: 'error',
		name: 'TransactionFailed',
		inputs: [
			{ name: 'target', type: 'address' },
			{ name: 'returnData', type: 'bytes' },
		],
	},
	{
		type: 'error',
		name: 'ZeroAddressNotAllowed',
		inputs: [],
	},
	{
		type: 'event',
		name: 'TransactionExecuted',
		inputs: [
			{ name: 'to', type: 'address', indexed: true },
			{ name: 'value', type: 'uint256', indexed: false },
			{ name: 'data', type: 'bytes', indexed: false },
			{ name: 'nonce', type: 'uint256', indexed: false },
		],
	},
	{
		type: 'function',
		name: 'execute',
		inputs: [
			{ name: 'to', type: 'address' },
			{ name: 'value', type: 'uint256' },
			{ name: 'data', type: 'bytes' },
			{ name: 'gasLimit', type: 'uint256' },
			{ name: 'deadline', type: 'uint256' },
			{ name: 'webAuthnSignature', type: 'bytes' },
		],
		outputs: [{ name: '', type: 'bytes' }],
		stateMutability: 'nonpayable',
	},
	{
		type: 'function',
		name: 'nonce',
		inputs: [],
		outputs: [{ name: '', type: 'uint256' }],
		stateMutability: 'view',
	},
	{
		type: 'function',
		name: 'publicKeyX',
		inputs: [],
		outputs: [{ name: '', type: 'uint256' }],
		stateMutability: 'view',
	},
	{
		type: 'function',
		name: 'publicKeyY',
		inputs: [],
		outputs: [{ name: '', type: 'uint256' }],
		stateMutability: 'view',
	},
	{
		type: 'receive',
		stateMutability: 'payable',
	},
] as const

/**
 * Contract addresses (from .env)
 * Factory: 0xa0e951982a746dd56fa37a6ad8436c939c4d46b8 (Polygon Amoy)
 */
export const CONTRACTS = {
	FACTORY: NEXT_PUBLIC_FACTORY_ADDRESS,
} as const

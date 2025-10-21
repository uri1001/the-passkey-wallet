// mock wallet data for testing and demonstration

import type { Transaction } from '@/types/transaction'

/**
 * mock transaction history for demonstration
 */
export const MOCK_TRANSACTIONS: Transaction[] = [
	{
		id: '1',
		type: 'receive',
		from: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
		to: '0x1234567890123456789012345678901234567890',
		amount: '0.5',
		status: 'confirmed',
		timestamp: Date.now() - 3600000, // 1 hour ago
		txHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
	},
	{
		id: '2',
		type: 'send',
		from: '0x1234567890123456789012345678901234567890',
		to: '0x9876543210987654321098765432109876543210',
		amount: '0.1',
		status: 'confirmed',
		timestamp: Date.now() - 7200000, // 2 hours ago
		txHash: '0x1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff',
	},
	{
		id: '3',
		type: 'send',
		from: '0x1234567890123456789012345678901234567890',
		to: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
		amount: '0.25',
		status: 'pending',
		timestamp: Date.now() - 300000, // 5 minutes ago
		txHash: '0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321',
	},
	{
		id: '4',
		type: 'receive',
		from: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
		to: '0x1234567890123456789012345678901234567890',
		amount: '1.0',
		status: 'confirmed',
		timestamp: Date.now() - 86400000, // 1 day ago
		txHash: '0x4444444444444444444444444444444444444444444444444444444444444444',
	},
	{
		id: '5',
		type: 'deploy',
		from: '0x1234567890123456789012345678901234567890',
		to: '0x1234567890123456789012345678901234567890',
		amount: '0',
		status: 'confirmed',
		timestamp: Date.now() - 172800000, // 2 days ago
		txHash: '0x9999999999999999999999999999999999999999999999999999999999999999',
	},
]

/**
 * sample passkey names for demonstration
 */
export const SAMPLE_PASSKEY_NAMES = [
	'MacBook Touch ID',
	'iPhone Passkey',
	'Security Key',
	'Windows Hello',
	'Android Biometric',
] as const

/**
 * sample wallet addresses for testing
 */
export const SAMPLE_ADDRESSES = [
	'0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
	'0x9876543210987654321098765432109876543210',
	'0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
	'0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
] as const

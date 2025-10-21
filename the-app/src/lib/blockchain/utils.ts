// blockchain utility functions for formatting and mock data generation
// NO 'use client' directive - these utilities work in both client and server contexts

import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import type { PublicKeyCoordinates } from '@/types/passkey'
import { getAddress, keccak256, toBytes } from 'viem'

/**
 * generate deterministic salt from user email
 *
 * Works in both client and server contexts.
 * Used for CREATE2 deterministic wallet addresses.
 *
 * @param email - user email address
 * @returns keccak256 hash as bytes32
 */
export const generateSalt = (email: string): `0x${string}` => {
	return keccak256(toBytes(email))
}

/**
 * generate deterministic mock wallet address from public key
 * same public key always produces same address
 *
 * @param publicKey - P-256 public key coordinates
 * @returns Checksummed Ethereum address
 */
export const generateMockAddress = (publicKey: PublicKeyCoordinates): string => {
	// combine x and y coordinates
	const combined = publicKey.x + publicKey.y

	// take first 40 hex characters (excluding 0x prefixes)
	const hexWithoutPrefix = combined.replace(/0x/g, '')
	const addressHex = hexWithoutPrefix.slice(0, 40)

	// pad if needed and add 0x prefix
	const paddedAddress = '0x' + addressHex.padEnd(40, '0')

	// return checksummed address
	return getAddress(paddedAddress)
}

/**
 * generate random mock transaction hash
 * different each time for variety
 *
 * @returns Transaction hash as 0x-prefixed hex string
 */
export const generateMockTxHash = (): string => {
	const randomHex = Array.from({ length: 64 }, () =>
		Math.floor(Math.random() * 16).toString(16),
	).join('')

	return '0x' + randomHex
}

/**
 * format balance for display
 *
 * @param balance - Balance as string
 * @param decimals - Number of decimal places (default: 4)
 * @returns Formatted balance
 */
export const formatBalance = (balance: string, decimals = 4): string => {
	const num = parseFloat(balance)

	if (isNaN(num)) {
		return '0.0000'
	}

	return num.toFixed(decimals)
}

/**
 * truncate address for display
 *
 * @param address - Full Ethereum address
 * @param chars - Number of characters to show on each side (default: 4)
 * @returns Truncated address (e.g., "0x1234...5678")
 */
export const truncateAddress = (address: string, chars = 4): string => {
	if (!address || address.length < chars * 2 + 2) {
		return address
	}

	return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`
}

/**
 * get blockchain explorer URL
 *
 * @param hash - Transaction hash or address
 * @param type - Type of explorer view ('tx' or 'address')
 * @returns Full explorer URL
 */
export const getExplorerUrl = (hash: string, type: 'tx' | 'address' = 'tx'): string => {
	return `${BLOCKCHAIN_CONFIG.EXPLORER_URL}/${type}/${hash}`
}

/**
 * format amount with token symbol
 *
 * @param amount - Amount as string
 * @param symbol - Token symbol (default: native token)
 * @returns Formatted amount with symbol
 */
export const formatAmount = (
	amount: string,
	symbol: string = BLOCKCHAIN_CONFIG.NATIVE_TOKEN,
): string => {
	return `${formatBalance(amount)} ${symbol}`
}

/**
 * truncate hash for display
 *
 * @param hash - Transaction or block hash
 * @param chars - Number of characters to show on each side (default: 6)
 * @returns Truncated hash
 */
export const truncateHash = (hash: string, chars = 6): string => {
	if (!hash || hash.length < chars * 2 + 2) {
		return hash
	}

	return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`
}

/**
 * check if string is valid Ethereum address
 *
 * @param address - Address to validate
 * @returns True if valid address
 */
export const isValidAddress = (address: string): boolean => {
	try {
		getAddress(address)
		return true
	} catch {
		return false
	}
}

/**
 * generate mock deployment address from timestamp
 * deterministic for same timestamp
 *
 * @param timestamp - Unix timestamp
 * @returns Mock contract address
 */
export const generateMockContractAddress = (timestamp: number): string => {
	// create deterministic hash from timestamp
	const hex = timestamp.toString(16).padStart(40, '0').slice(0, 40)
	return getAddress('0x' + hex)
}

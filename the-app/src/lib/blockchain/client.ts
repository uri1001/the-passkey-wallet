// viem public client for Polygon Amoy testnet (read-only operations)
// Universal module - works in both client and server contexts
// NO 'use client' directive needed - viem's createPublicClient is isomorphic

import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { createPublicClient, http } from 'viem'
import { polygonAmoy } from 'viem/chains'

/**
 * public client for reading blockchain data
 * read-only, no private keys or signing capabilities
 *
 * Works in both browser and Node.js server contexts.
 * Used by:
 * - Client components (wallet balance queries, address computation)
 * - Server actions (transaction receipt waiting, event queries)
 */
export const publicClient = createPublicClient({
	chain: polygonAmoy,
	transport: http(BLOCKCHAIN_CONFIG.RPC_URL),
})

// re-export useful utilities from viem
export { formatEther, getAddress, isAddress, parseEther } from 'viem'

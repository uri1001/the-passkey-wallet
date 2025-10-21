/**
 * Fork Helper for Hardhat V3
 *
 * Provides utilities for connecting to forked testnets in Hardhat V3.
 * Uses the connection override pattern recommended for Hardhat V3.
 *
 * Usage:
 *   // In your tests:
 *   import { connectWithFork } from './utils/fork-helper.js'
 *
 *   const connection = await connectWithFork()
 *   const publicClient = await connection.viem.getPublicClient()
 *
 * Environment Variables:
 *   FORK_BASE_SEPOLIA=true   - Fork Base Sepolia (P256Verifier fallback)
 *   FORK_POLYGON_AMOY=true   - Fork Polygon Amoy (RIP-7212 precompile)
 */

import hre from 'hardhat'
import type { NetworkConnection } from 'hardhat/types'

// Track if we've already logged the fork mode
let hasLoggedForkMode = false

/**
 * Connect to Hardhat network with optional forking based on environment variables
 *
 * This is the recommended way to handle forking in Hardhat V3, as the config file
 * doesn't support dynamic forking via environment variables.
 *
 * @returns Hardhat network connection (forked or local)
 */
export const connectWithFork = async (): Promise<NetworkConnection> => {
    const forkUrl =
        process.env.FORK_BASE_SEPOLIA === 'true'
            ? 'https://sepolia.base.org'
            : process.env.FORK_POLYGON_AMOY === 'true'
              ? process.env.POLYGON_AMOY_RPC_URL ||
                'https://polygon-amoy.g.alchemy.com/v2/GFiZ2yqrWWhzAumJpAnvy'
              : undefined

    if (forkUrl) {
        const networkName = forkUrl.includes('base.org') ? 'Base Sepolia' : 'Polygon Amoy'

        // Log only once per test run
        if (!hasLoggedForkMode) {
            console.log('🔧 Forking:', networkName)
            hasLoggedForkMode = true
        }

        return await hre.network.connect({
            override: {
                forking: {
                    url: forkUrl,
                },
            },
        })
    }

    // No forking - use local network
    return await hre.network.connect()
}

/**
 * Get the fork type currently active
 *
 * @returns 'base-sepolia' | 'polygon-amoy' | 'local'
 */
export const getForkType = (): 'base-sepolia' | 'polygon-amoy' | 'local' => {
    if (process.env.FORK_BASE_SEPOLIA === 'true') {
        return 'base-sepolia'
    }
    if (process.env.FORK_POLYGON_AMOY === 'true') {
        return 'polygon-amoy'
    }
    return 'local'
}

/**
 * Check if forking is enabled
 *
 * @returns true if any fork is enabled
 */
export const isForkingEnabled = (): boolean => {
    return process.env.FORK_BASE_SEPOLIA === 'true' || process.env.FORK_POLYGON_AMOY === 'true'
}

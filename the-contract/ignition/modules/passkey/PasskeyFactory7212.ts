import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

/**
 * PasskeyFactory7212 Deployment Module (RIP-7212 Version)
 *
 * Deploys the PasskeyFactory7212 contract for creating passkey-controlled wallets.
 * This version uses the RIP-7212 precompile at 0x0100 for P-256 signature verification.
 *
 * Gas Savings: ~3.4k gas per signature (vs ~330k with fallback)
 *
 * Factory uses CREATE2 for deterministic wallet addresses, allowing users to
 * predict their wallet address before deployment.
 *
 * Use this version ONLY for:
 * - Polygon PoS (mainnet)
 * - Polygon Amoy (testnet)
 * - Future chains with RIP-7212 support
 *
 * For all other networks, use PasskeyFactory instead.
 */
const PasskeyFactory7212Module = buildModule('PasskeyFactory7212Module', m => {
    const deployer = m.getAccount(0)

    // Deploy PasskeyFactory7212 (no constructor arguments)
    const factory = m.contract('PasskeyFactory7212', [], {
        from: deployer,
    })

    return { factory }
})

export default PasskeyFactory7212Module

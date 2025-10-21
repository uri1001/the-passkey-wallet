import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

/**
 * PasskeyFactory Deployment Module
 *
 * Deploys the PasskeyFactory contract for creating passkey-controlled wallets.
 * This version uses Daimo's p256-verifier fallback contract.
 *
 * Factory uses CREATE2 for deterministic wallet addresses, allowing users to
 * predict their wallet address before deployment.
 *
 * Use this version for:
 * - Networks without RIP-7212 support (most chains)
 * - Base, Optimism, Arbitrum, Ethereum, etc.
 *
 * For RIP-7212 networks (Polygon), use PasskeyFactory7212 instead.
 */
const PasskeyFactoryModule = buildModule('PasskeyFactoryModule', m => {
    const deployer = m.getAccount(0)

    // Deploy PasskeyFactory (no constructor arguments)
    const factory = m.contract('PasskeyFactory', [], {
        from: deployer,
    })

    return { factory }
})

export default PasskeyFactoryModule

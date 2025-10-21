import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

/**
 * PasskeyWallet Deployment Module
 *
 * Deploys a single PasskeyWallet for testing purposes.
 * This version uses Daimo's p256-verifier fallback contract.
 *
 * IMPORTANT: In production, wallets should be created via PasskeyFactory,
 * not deployed directly. This module is for testing only.
 *
 * The wallet is controlled by P-256 passkey signatures and requires:
 * - publicKeyX: X coordinate of P-256 public key
 * - publicKeyY: Y coordinate of P-256 public key
 *
 * Use this version for:
 * - Networks without RIP-7212 support (most chains)
 * - Base, Optimism, Arbitrum, Ethereum, etc.
 *
 * For RIP-7212 networks (Polygon), use PasskeyWallet7212 instead.
 */
const PasskeyWalletModule = buildModule('PasskeyWalletModule', m => {
    const deployer = m.getAccount(0)

    // Test P-256 public key coordinates (for testing only)
    // In production, these should come from actual passkey creation
    const publicKeyX = m.getParameter(
        'publicKeyX',
        '0x1234567890123456789012345678901234567890123456789012345678901234',
    )
    const publicKeyY = m.getParameter(
        'publicKeyY',
        '0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd',
    )

    // Deploy PasskeyWallet
    const wallet = m.contract('PasskeyWallet', [publicKeyX, publicKeyY], {
        from: deployer,
    })

    return { wallet, publicKeyX, publicKeyY }
})

export default PasskeyWalletModule

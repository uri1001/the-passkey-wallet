import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

/**
 * PasskeyWallet7212 Deployment Module (RIP-7212 Version)
 *
 * Deploys a single PasskeyWallet7212 for testing purposes.
 * This version uses the RIP-7212 precompile at 0x0100 for P-256 signature verification.
 *
 * Gas Savings: ~3.4k gas per signature (vs ~330k with fallback)
 *
 * IMPORTANT: In production, wallets should be created via PasskeyFactory7212,
 * not deployed directly. This module is for testing only.
 *
 * The wallet is controlled by P-256 passkey signatures and requires:
 * - publicKeyX: X coordinate of P-256 public key
 * - publicKeyY: Y coordinate of P-256 public key
 *
 * Use this version ONLY for:
 * - Polygon PoS (mainnet)
 * - Polygon Amoy (testnet)
 * - Future chains with RIP-7212 support
 *
 * For all other networks, use PasskeyWallet instead.
 */
const PasskeyWallet7212Module = buildModule('PasskeyWallet7212Module', m => {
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

    // Deploy PasskeyWallet7212
    const wallet = m.contract('PasskeyWallet7212', [publicKeyX, publicKeyY], {
        from: deployer,
    })

    return { wallet, publicKeyX, publicKeyY }
})

export default PasskeyWallet7212Module

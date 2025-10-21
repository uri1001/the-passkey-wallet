/**
 * P256Verifier Deployment Utilities for Local Testing
 *
 * Deploys P256Verifier at a deterministic address for local Hardhat testing.
 *
 * Deterministic Address Calculation:
 * - Deployer: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (Hardhat account 0)
 * - Nonce: 0 (first contract deployment)
 * - Result: 0x5FbDB2315678afecb367f032d93F642f64180aa3
 *
 * This address is used by P256Local.sol library.
 *
 * Production: Uses canonical 0xc2b78104907F722DABAc4C69f826a522B2754De4
 * Testing: Uses deterministic 0x5FbDB2315678afecb367f032d93F642f64180aa3
 */

import { encodeAbiParameters, parseAbiParameters, type Hex } from 'viem'

import { connectWithFork } from './fork-helper.js'

/**
 * Canonical P256Verifier address (production - on mainnet/L2s)
 */
export const P256_VERIFIER_CANONICAL: Hex = '0xc2b78104907F722DABAc4C69f826a522B2754De4'

/**
 * Deterministic local P256Verifier address (testing - on Hardhat network)
 * This is calculated as: getContractAddress({ from: HardhatAccount0, nonce: 0 })
 */
export const P256_VERIFIER_LOCAL: Hex = '0x5FbDB2315678afecb367f032d93F642f64180aa3'

/**
 * Track if verifier has been deployed
 */
let verifierDeployed = false

/**
 * Setup P256 verification for testing
 *
 * Behavior depends on network:
 * - Forking with RIP-7212 (Polygon Amoy): Uses precompile at 0x0100 (no deployment needed)
 * - Forking without RIP-7212 (Base Sepolia): Uses fallback at 0xc2b7... (already deployed)
 * - Local network: Not supported for *7212 contracts (no precompile or fallback)
 *
 * @returns P256 verifier address (precompile or fallback)
 */
export const setupP256VerifierForTests = async (): Promise<Hex> => {
    // Return precompile address when using *7212 contracts
    const RIP_7212_PRECOMPILE: Hex = '0x0000000000000000000000000000000000000100'

    if (verifierDeployed) {
        console.log('      ℹ P256 verification already set up')
        return RIP_7212_PRECOMPILE
    }

    const connection = await connectWithFork()
    const publicClient = await connection.viem.getPublicClient()

    console.log('      🔍 Checking for P256 verification...')

    // Check network info
    const chainId = await publicClient.getChainId()
    console.log(
        '      ℹ Chain ID:',
        chainId,
        chainId === 80002 ? '(Polygon Amoy)' : chainId === 84532 ? '(Base Sepolia)' : '(Local)',
    )

    // Check if RIP-7212 precompile exists (e.g., Polygon Amoy fork)
    console.log('      🔍 Testing RIP-7212 precompile at 0x0100...')
    try {
        const testHash = '0x0000000000000000000000000000000000000000000000000000000000000000' as Hex
        const testInput = encodeAbiParameters(
            parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
            [testHash, 1n, 1n, 1n, 1n],
        )

        const result = await publicClient.call({
            to: RIP_7212_PRECOMPILE,
            data: testInput,
        })

        if (result.data) {
            console.log('      ✅ RIP-7212 precompile FOUND and working!')
            verifierDeployed = true
            return RIP_7212_PRECOMPILE
        }
    } catch (e: any) {
        console.log('      ℹ RIP-7212 precompile not available:', e.message.split('\n')[0])
    }

    // Check if fallback contract exists (e.g., Base Sepolia fork)
    console.log('      🔍 Checking for fallback contract at 0xc2b7...')
    const fallbackCode = await publicClient.getBytecode({ address: P256_VERIFIER_CANONICAL })
    if (fallbackCode && fallbackCode !== '0x') {
        console.log('      ✅ P256Verifier fallback contract found at', P256_VERIFIER_CANONICAL)
        verifierDeployed = true
        return P256_VERIFIER_CANONICAL
    }

    // Neither precompile nor fallback found
    console.warn('      ⚠️  No P256 verifier found!')
    console.warn('      ⚠️  Passkey tests require forking to access P256 verification')
    console.warn('      💡 Run: npm run test:base (fallback) or npm run test:amoy (precompile)')

    verifierDeployed = true

    // Return null to signal that P256 verification is not available
    // Tests should skip when this returns null
    return null as any as Hex
}

/**
 * Reset the deployment flag (for test isolation)
 */
export const resetP256VerifierSetup = (): void => {
    verifierDeployed = false
}

/**
 * P256 verification method detected
 */
export type P256Method = 'precompile' | 'fallback' | 'none'

/**
 * Passkey contract names based on P256 method
 */
export type PasskeyContractNames = {
    wallet: 'PasskeyWallet' | 'PasskeyWallet7212'
    factory: 'PasskeyFactory' | 'PasskeyFactory7212'
    method: P256Method
    verifierAddress: Hex | null
}

/**
 * Detect which P256 verification method is available and return appropriate contract names
 *
 * Strategy:
 * 1. Check for RIP-7212 precompile at 0x0100 (Polygon Amoy)
 *    → Use PasskeyWallet7212 + PasskeyFactory7212
 * 2. Check for fallback contract at 0xc2b7... (Base Sepolia)
 *    → Use PasskeyWallet + PasskeyFactory
 * 3. Neither found (local network)
 *    → Return 'none', tests should skip
 *
 * @returns Contract names and verification method details
 */
export const getPasskeyContractNames = async (): Promise<PasskeyContractNames> => {
    const RIP_7212_PRECOMPILE: Hex = '0x0000000000000000000000000000000000000100'

    const connection = await connectWithFork()
    const publicClient = await connection.viem.getPublicClient()

    // Step 1: Check for RIP-7212 precompile
    const precompileCode = await publicClient.getBytecode({ address: RIP_7212_PRECOMPILE })

    // Precompiles have no bytecode, but regular contracts do
    if (!precompileCode || precompileCode === '0x') {
        // Try calling the precompile with valid test data
        // Valid P256 signature from Wycheproof test vectors
        try {
            const hash = '0xbb5a52f42f9c9261ed4361f59422a1e30036e7c32b270c8807a419feca605023' as Hex
            const r = 19738613187745101558623338726804762177711919211234071563652772152683725073944n
            const s = 34753961278895633991577816754222591531863837041401341770838584739693604822390n
            const x = 18614955573315897657680976650685450080931919913269223958732452353593824192568n
            const y = 90223116347859880166570198725387569567414254547569925327988539833150573990206n

            const testInput = encodeAbiParameters(
                parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
                [hash, r, s, x, y],
            )

            const result = await publicClient.call({
                to: RIP_7212_PRECOMPILE,
                data: testInput,
            })

            // Per RIP-7212 spec: valid signature returns 0x01, invalid returns 0x (empty)
            // Check if result is exactly 0x01 (valid signature)
            if (result.data && result.data.length > 0) {
                const returnValue = BigInt(result.data)

                if (returnValue === 1n) {
                    console.log(
                        '      ✅ RIP-7212 precompile detected! Using PasskeyWallet7212 contracts',
                    )
                    return {
                        wallet: 'PasskeyWallet7212',
                        factory: 'PasskeyFactory7212',
                        method: 'precompile',
                        verifierAddress: RIP_7212_PRECOMPILE,
                    }
                }
            }
        } catch (e: any) {
            // Precompile not available - this is expected on networks without RIP-7212
            console.log('      ℹ RIP-7212 precompile test failed:', e.message.split('\n')[0])
            console.log('      🔍 Full error:', e.shortMessage || e.message)
        }
    }

    // Step 2: Check for fallback contract
    const fallbackCode = await publicClient.getBytecode({ address: P256_VERIFIER_CANONICAL })

    if (fallbackCode && fallbackCode !== '0x' && fallbackCode.length > 10) {
        console.log('      ✅ P256Verifier fallback found! Using PasskeyWallet contracts')
        return {
            wallet: 'PasskeyWallet',
            factory: 'PasskeyFactory',
            method: 'fallback',
            verifierAddress: P256_VERIFIER_CANONICAL,
        }
    }

    // Step 3: Neither found
    console.log('      ⚠️  No P256 verification available - tests will skip')
    return {
        wallet: 'PasskeyWallet7212',
        factory: 'PasskeyFactory7212',
        method: 'none',
        verifierAddress: null,
    }
}

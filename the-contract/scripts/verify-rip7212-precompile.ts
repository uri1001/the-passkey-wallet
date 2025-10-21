/**
 * RIP-7212 Precompile Verification Script
 *
 * This script definitively tests whether the RIP-7212 P256 verification precompile
 * is deployed and functional on Polygon Amoy (or any other network).
 *
 * RIP-7212 Specification:
 * - Address: 0x0000000000000000000000000000000000000100
 * - Input: 160 bytes (hash:32, r:32, s:32, x:32, y:32)
 * - Output: 1 byte (0x01 for valid, 0x00 for invalid)
 * - Gas cost: ~3,450 gas (vs ~330,000 for Solidity fallback)
 *
 * Usage:
 *   # Test on Polygon Amoy fork
 *   FORK_POLYGON_AMOY=true npx tsx scripts/verify-rip7212-precompile.ts
 *
 *   # Test on Base Sepolia fork (should NOT have precompile)
 *   FORK_BASE_SEPOLIA=true npx tsx scripts/verify-rip7212-precompile.ts
 *
 * References:
 * - EIP-7212: https://eips.ethereum.org/EIPS/eip-7212
 * - Polygon RIP Support: https://polygon.technology/blog/polygon-zkevm-is-now-the-first-zk-rollup-to-support-account-abstraction
 */

import { encodeAbiParameters, parseAbiParameters, type Hex } from 'viem'

import { connectWithFork, getForkType } from '../tests/utils/fork-helper.js'

const PRECOMPILE_ADDRESS: Hex = '0x0000000000000000000000000000000000000100'

// Valid P256 signature from Wycheproof test vectors
const VALID_SIGNATURE = {
    hash: '0xbb5a52f42f9c9261ed4361f59422a1e30036e7c32b270c8807a419feca605023' as Hex,
    r: 19738613187745101558623338726804762177711919211234071563652772152683725073944n,
    s: 34753961278895633991577816754222591531863837041401341770838584739693604822390n,
    x: 18614955573315897657680976650685450080931919913269223958732452353593824192568n,
    y: 90223116347859880166570198725387569567414254547569925327988539833150573990206n,
}

// Invalid signature (r + 1, should fail)
const INVALID_SIGNATURE = {
    hash: '0xbb5a52f42f9c9261ed4361f59422a1e30036e7c32b270c8807a419feca605023' as Hex,
    r: 19738613187745101558623338726804762177711919211234071563652772152683725073945n, // r + 1
    s: 34753961278895633991577816754222591531863837041401341770838584739693604822390n,
    x: 18614955573315897657680976650685450080931919913269223958732452353593824192568n,
    y: 90223116347859880166570198725387569567414254547569925327988539833150573990206n,
}

const main = async () => {
    console.log('\n' + '='.repeat(70))
    console.log('RIP-7212 P256 Precompile Verification')
    console.log('='.repeat(70))
    console.log('Testing precompile at:', PRECOMPILE_ADDRESS)
    console.log('Fork Type:', getForkType())
    console.log('='.repeat(70) + '\n')

    const connection = await connectWithFork()
    const publicClient = await connection.viem.getPublicClient()

    // Step 1: Get network information
    console.log('Step 1: Network Information')
    console.log('-'.repeat(70))
    const chainId = await publicClient.getChainId()
    const blockNumber = await publicClient.getBlockNumber()
    console.log('   Chain ID:', chainId)
    console.log('   Block Number:', blockNumber.toString())
    console.log(
        '   Network:',
        chainId === 80002
            ? 'Polygon Amoy'
            : chainId === 84532
              ? 'Base Sepolia'
              : chainId === 31337
                ? '(Forked/Local)'
                : 'Unknown',
    )
    console.log()

    // Step 2: Check for bytecode at precompile address
    console.log('Step 2: Bytecode Check')
    console.log('-'.repeat(70))
    const bytecode = await publicClient.getBytecode({ address: PRECOMPILE_ADDRESS })
    console.log('   Bytecode at 0x0100:', bytecode || '(none)')

    if (bytecode && bytecode !== '0x') {
        console.log('   ⚠️  WARNING: Address has bytecode - NOT a precompile!')
        console.log('   Precompiles have no bytecode, they are native VM functions.')
        console.log()
        return
    } else {
        console.log('   ✅ No bytecode found - Could be a precompile')
    }
    console.log()

    // Step 3: Test with valid signature
    console.log('Step 3: Testing with VALID P256 Signature')
    console.log('-'.repeat(70))

    const validInput = encodeAbiParameters(
        parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
        [
            VALID_SIGNATURE.hash,
            VALID_SIGNATURE.r,
            VALID_SIGNATURE.s,
            VALID_SIGNATURE.x,
            VALID_SIGNATURE.y,
        ],
    )

    try {
        const validResult = await publicClient.call({
            to: PRECOMPILE_ADDRESS,
            data: validInput,
        })

        console.log('   Response data:', validResult.data || '(empty)')

        if (validResult.data && validResult.data.length > 0) {
            const returnValue = BigInt(validResult.data)
            console.log(
                '   Return value:',
                returnValue.toString(),
                returnValue === 1n
                    ? '(VALID ✅)'
                    : returnValue === 0n
                      ? '(INVALID ❌)'
                      : '(UNEXPECTED)',
            )

            if (returnValue === 1n) {
                console.log('   ✅ SUCCESS: Precompile correctly validated the signature!')
            } else {
                console.log('   ❌ UNEXPECTED: Valid signature returned', returnValue.toString())
            }
        } else {
            console.log('   ❌ FAILED: No response data')
        }

        // Measure gas usage
        if (validResult.data) {
            const gasEstimate = await publicClient.estimateGas({
                to: PRECOMPILE_ADDRESS,
                data: validInput,
            })
            console.log('   Gas used: ~', gasEstimate.toString(), 'gas')

            if (gasEstimate < 10000n) {
                console.log('   ✅ Gas usage indicates PRECOMPILE (< 10k gas)')
            } else {
                console.log('   ⚠️  High gas usage - might be contract fallback')
            }
        }
    } catch (e: any) {
        console.log('   ❌ FAILED: Call reverted')
        console.log('   Error:', e.message.split('\n')[0])
    }
    console.log()

    // Step 4: Test with invalid signature
    console.log('Step 4: Testing with INVALID P256 Signature (r + 1)')
    console.log('-'.repeat(70))

    const invalidInput = encodeAbiParameters(
        parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
        [
            INVALID_SIGNATURE.hash,
            INVALID_SIGNATURE.r,
            INVALID_SIGNATURE.s,
            INVALID_SIGNATURE.x,
            INVALID_SIGNATURE.y,
        ],
    )

    try {
        const invalidResult = await publicClient.call({
            to: PRECOMPILE_ADDRESS,
            data: invalidInput,
        })

        console.log('   Response data:', invalidResult.data || '(empty)')

        if (invalidResult.data && invalidResult.data.length > 0) {
            const returnValue = BigInt(invalidResult.data)
            console.log(
                '   Return value:',
                returnValue.toString(),
                returnValue === 0n
                    ? '(INVALID ✅)'
                    : returnValue === 1n
                      ? '(VALID ❌)'
                      : '(UNEXPECTED)',
            )

            if (returnValue === 0n) {
                console.log('   ✅ SUCCESS: Precompile correctly rejected invalid signature!')
            } else {
                console.log('   ❌ UNEXPECTED: Invalid signature returned', returnValue.toString())
            }
        } else {
            console.log('   ❌ FAILED: No response data')
        }
    } catch (e: any) {
        console.log('   ❌ FAILED: Call reverted')
        console.log('   Error:', e.message.split('\n')[0])
    }
    console.log()

    // Step 5: Final verdict
    console.log('=' + '='.repeat(70))
    console.log('VERDICT')
    console.log('='.repeat(70))

    // Try one more comprehensive test
    try {
        const testResult = await publicClient.call({
            to: PRECOMPILE_ADDRESS,
            data: validInput,
        })

        if (testResult.data && BigInt(testResult.data) === 1n) {
            console.log('✅ RIP-7212 Precompile IS DEPLOYED and FUNCTIONAL')
            console.log()
            console.log('   Your network supports the RIP-7212 P256 verification precompile!')
            console.log('   You can use PasskeyWallet7212 + PasskeyFactory7212 contracts.')
            console.log('   Expected gas cost: ~3,450 gas (98% cheaper than fallback)')
        } else {
            console.log('⚠️  RIP-7212 Precompile NOT FOUND or MALFUNCTIONING')
            console.log()
            console.log('   Possible reasons:')
            console.log('   1. Network does not support RIP-7212 yet')
            console.log('   2. Precompile is at a different address')
            console.log('   3. Implementation differs from EIP-7212 spec')
            console.log()
            console.log('   Solution: Use PasskeyWallet + PasskeyFactory (fallback contracts)')
            console.log('   Expected gas cost: ~330,000 gas (Solidity implementation)')
        }
    } catch (e: any) {
        console.log('❌ RIP-7212 Precompile NOT AVAILABLE')
        console.log()
        console.log('   Error:', e.message)
        console.log()
        console.log('   Solution: Use PasskeyWallet + PasskeyFactory (fallback contracts)')
    }

    console.log('='.repeat(70) + '\n')
}

main()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('\n❌ Fatal Error:', error.message)
        process.exit(1)
    })

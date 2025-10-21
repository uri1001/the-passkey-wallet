/**
 * Test Fork Helper
 *
 * Verifies that the fork helper works correctly with environment variables
 */

import { connectWithFork, getForkType, isForkingEnabled } from '../tests/utils/fork-helper.js'

const main = async () => {
    console.log('\n========================================')
    console.log('Testing Fork Helper - Detailed Debug')
    console.log('========================================')
    console.log('📊 Step 1: Checking fork configuration')
    console.log('   Fork Type:', getForkType())
    console.log('   Forking Enabled:', isForkingEnabled())
    console.log('========================================\n')

    console.log('📊 Step 2: Connecting to network...')
    try {
        const connection = await connectWithFork()
        console.log('✅ Step 2: Network connection established!')

        console.log('\n📊 Step 3: Getting public client...')
        const publicClient = await connection.viem.getPublicClient()
        console.log('✅ Step 3: Public client retrieved!')

        console.log('\n📊 Step 4: Fetching chain information...')
        const chainId = await publicClient.getChainId()
        console.log('   Chain ID:', chainId)

        const blockNumber = await publicClient.getBlockNumber()
        console.log('   Block Number:', blockNumber.toString())
        console.log('✅ Step 4: Chain information retrieved!')

        console.log('\n========================================')
        console.log('📊 Analysis:')
        console.log('========================================')

        if (blockNumber > 1000n) {
            console.log('✅ FORK IS WORKING!')
            console.log('   Block number', blockNumber.toString(), 'indicates forked state')

            // Try to read P256Verifier based on fork type
            if (getForkType() === 'base-sepolia') {
                console.log('\n📊 Step 5: Checking P256Verifier on Base Sepolia...')
                const code = await publicClient.getBytecode({
                    address: '0xc2b78104907F722DABAc4C69f826a522B2754De4',
                })
                const exists = code && code !== '0x'
                console.log('   P256Verifier contract exists:', exists ? 'YES ✅' : 'NO ❌')
                if (exists) {
                    console.log('   Bytecode length:', code!.length, 'characters')
                }
            }

            if (getForkType() === 'polygon-amoy') {
                console.log('\n📊 Step 5: Testing RIP-7212 precompile on Polygon Amoy...')
                try {
                    const testResult = await publicClient.call({
                        to: '0x0000000000000000000000000000000000000100',
                        data: '0x' + '00'.repeat(160), // 160 bytes of zeros
                    })
                    console.log(
                        '   RIP-7212 precompile response:',
                        testResult.data ? 'YES ✅' : 'NO ❌',
                    )
                    if (testResult.data) {
                        console.log('   Response data:', testResult.data)
                    }
                } catch (e: any) {
                    console.log('   RIP-7212 precompile error:', e.message.split('\n')[0])
                }
            }
        } else {
            console.log('ℹ️  Local network (no fork)')
            console.log('   Block number', blockNumber.toString(), 'is too low for a fork')
        }

        console.log('\n========================================')
        console.log('✅ All steps completed successfully!')
        console.log('========================================\n')
    } catch (error: any) {
        console.error('\n❌ Error during fork test!')
        console.error('   Error message:', error.message)
        console.error('   Error type:', error.constructor.name)

        if (error.message.includes('429')) {
            console.error('\n💡 Rate Limit Detected!')
            console.error('   The RPC endpoint is rate limiting requests.')
            console.error('   Solutions:')
            console.error('   1. Wait a few minutes and try again')
            console.error('   2. Get a free API key from https://www.alchemy.com/')
            console.error('   3. Set POLYGON_AMOY_RPC_URL environment variable')
            console.error(
                '      Example: POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY',
            )
        }

        console.error('\n========================================\n')
        throw error
    }
}

main()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('\n❌ Error:', error.message)
        process.exit(1)
    })

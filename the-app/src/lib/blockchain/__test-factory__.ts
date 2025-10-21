/* eslint-disable no-console, func-style */
// test script for verifying factory contract connection
// run with: npx tsx src/lib/blockchain/__test-factory__.ts

// load environment from .env file (tsx doesn't do this automatically)
import { config } from 'dotenv'
config({ path: '.env' })

import { CONTRACTS, PASSKEY_FACTORY_ABI } from '@/config/contracts'
import { publicClient } from './client'

async function testFactoryConnection() {
	console.log('🧪 Testing Factory Contract Connection\n')
	console.log('Factory Address:', CONTRACTS.FACTORY)

	try {
		// test 1: read contract code (verify deployment)
		const code = await publicClient.getBytecode({
			address: CONTRACTS.FACTORY,
		})

		if (!code || code === '0x') {
			throw new Error('No contract code found at factory address')
		}

		console.log('✅ Contract deployed:', code.slice(0, 20) + '...')

		// test 2: compute address for test public key
		const testPublicKeyX = BigInt(
			'0x1234567890123456789012345678901234567890123456789012345678901234',
		)
		const testPublicKeyY = BigInt(
			'0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd',
		)
		const testSalt =
			'0x0000000000000000000000000000000000000000000000000000000000000001' as `0x${string}`

		const computedAddress = await publicClient.readContract({
			address: CONTRACTS.FACTORY,
			abi: PASSKEY_FACTORY_ABI,
			functionName: 'computeAddress',
			args: [testPublicKeyX, testPublicKeyY, testSalt],
		})

		console.log('✅ computeAddress() works:', computedAddress)

		console.log('\n✅ All tests passed!')
	} catch (error) {
		console.error('❌ Test failed:', error)
		process.exit(1)
	}
}

testFactoryConnection()

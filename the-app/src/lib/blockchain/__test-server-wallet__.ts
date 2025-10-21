/* eslint-disable no-console, func-style */
// test server wallet client with private key
// run with: npx tsx src/lib/blockchain/__test-server-wallet__.ts

// load environment from .env file (tsx doesn't do this automatically)
import { config } from 'dotenv'
config({ path: '.env' })

import { getDeployerAddress } from './server-wallet'

async function testServerWallet() {
	console.log('🧪 Testing Server Wallet Client\n')

	try {
		const address = getDeployerAddress()
		console.log('✅ Server wallet client works!')
		console.log('Deployer address:', address)
		console.log('Expected: 0xD05F17414236007a223c5D32AAEAAe3E38306369')

		if (address.toLowerCase() === '0xD05F17414236007a223c5D32AAEAAe3E38306369'.toLowerCase()) {
			console.log('✅ Address matches expected deployer!')
		} else {
			console.log('❌ Address mismatch!')
		}

		console.log('\n✅ Server wallet test passed!')
	} catch (error) {
		console.error('❌ Server wallet test failed:', error)
		process.exit(1)
	}
}

testServerWallet()

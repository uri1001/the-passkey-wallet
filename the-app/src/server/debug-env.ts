'use server'

// Debug server action to check environment variables
// This helps diagnose why deployment might be failing

export const debugEnvironmentVariables = async () => {
	// eslint-disable-next-line no-console
	console.log('🔍 [DEBUG-ENV] Environment variable check:')
	// eslint-disable-next-line no-console
	console.log('NODE_ENV:', process.env.NODE_ENV)
	// eslint-disable-next-line no-console
	console.log('NEXT_PUBLIC_CHAIN_ID:', process.env.NEXT_PUBLIC_CHAIN_ID || 'undefined')
	// eslint-disable-next-line no-console
	console.log(
		'DEPLOYER_PRIVATE_KEY exists?',
		!!process.env.DEPLOYER_PRIVATE_KEY,
		'length:',
		process.env.DEPLOYER_PRIVATE_KEY?.length || 0,
	)
	// eslint-disable-next-line no-console
	console.log('POLYGON_AMOY_RPC:', process.env.POLYGON_AMOY_RPC || 'undefined')
	// eslint-disable-next-line no-console
	console.log('COMPANY:', process.env.COMPANY || 'undefined')
	// eslint-disable-next-line no-console
	console.log('COMPANY_DOMAIN:', process.env.COMPANY_DOMAIN || 'undefined')
	// eslint-disable-next-line no-console
	console.log('APP_NAME:', process.env.APP_NAME || 'undefined')

	// Check which .env files exist
	const fs = await import('fs')
	const path = await import('path')

	const envFiles = ['.env', '.env.local', '.env.development', '.env.production']
	// eslint-disable-next-line no-console
	console.log('\n📁 [DEBUG-ENV] Checking .env files:')
	for (const file of envFiles) {
		const exists = fs.existsSync(path.join(process.cwd(), file))
		// eslint-disable-next-line no-console
		console.log(`  ${file}:`, exists ? '✅ exists' : '❌ missing')
	}

	return {
		NODE_ENV: process.env.NODE_ENV,
		NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID,
		HAS_DEPLOYER_KEY: !!process.env.DEPLOYER_PRIVATE_KEY,
		DEPLOYER_KEY_LENGTH: process.env.DEPLOYER_PRIVATE_KEY?.length || 0,
		HAS_POLYGON_RPC: !!process.env.POLYGON_AMOY_RPC,
		HAS_COMPANY: !!process.env.COMPANY,
	}
}

// helper utilities for typed environment variable access with runtime validation
// adapted for Next.js client bundle with static process.env.* property access

// NOTE: Keep this file dependency-free to avoid circular imports. Logging falls back to
// console.warn, which is always available both on the server (Node.js) and the browser.

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------
const PLACEHOLDER_RE = /^<.*>$/

const warn = (msg: string): void => {
	// eslint-disable-next-line no-console
	console.warn(`⚠️  ${msg}`)
}

const check = (name: string, raw: string | undefined): void => {
	if (raw === undefined || raw === '') {
		warn(`Environment variable ${name} is not defined`)
	} else if (PLACEHOLDER_RE.test(raw)) {
		warn(`Environment variable ${name} is a default value: ${raw}`)
	}
}

const getString = (name: string, fallback?: string): string => {
	const raw = process.env[name]
	check(name, raw ?? fallback)
	return raw ?? fallback ?? ''
}

// ---------------------------------------------------------------------------
// Core environment
// ---------------------------------------------------------------------------

type Env = 'development' | 'preview' | 'production'

export const ENV: Env = (process.env.NODE_ENV as Env) || 'development'

// useful alias so we can keep the naming parity with the server implementation
export const NODE_ENV = ENV

// ---------------------------------------------------------------------------
// Company / Application
// ---------------------------------------------------------------------------

export const COMPANY = getString('COMPANY')
export const COMPANY_DOMAIN = getString('COMPANY_DOMAIN')
export const APP_NAME = getString('APP_NAME')

// ---------------------------------------------------------------------------
// URLs (public)
// ---------------------------------------------------------------------------

export const NEXT_PUBLIC_SERVER_ACCOUNT_URL = process.env.NEXT_PUBLIC_SERVER_ACCOUNT_URL as string

export const NEXT_PUBLIC_CLIENT_WEB_URL = process.env.NEXT_PUBLIC_CLIENT_WEB_URL as string
export const NEXT_PUBLIC_CLIENT_APP_URL = process.env.NEXT_PUBLIC_CLIENT_APP_URL as string
export const NEXT_PUBLIC_CLIENT_ACCOUNT_URL = process.env.NEXT_PUBLIC_CLIENT_ACCOUNT_URL as string

// ---------------------------------------------------------------------------
// Blockchain Configuration (Polygon Amoy Testnet)
// ---------------------------------------------------------------------------

// Public variables (exposed to client)
export const NEXT_PUBLIC_CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '80002', 10)
export const NEXT_PUBLIC_RPC_URL =
	process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc-amoy.polygon.technology'
export const NEXT_PUBLIC_EXPLORER_URL =
	process.env.NEXT_PUBLIC_EXPLORER_URL || 'https://amoy.polygonscan.com'
export const NEXT_PUBLIC_FACTORY_ADDRESS = (process.env.NEXT_PUBLIC_FACTORY_ADDRESS ||
	'0x05afffdf04efc89b54c073ec17ec02feab52d7d0') as `0x${string}`

// Server-side only (NEVER exposed to client - no NEXT_PUBLIC prefix)
// Used for gas sponsorship: server pays deployment gas with this key
/**
 * DEPLOYER_PRIVATE_KEY - Server-side ONLY
 *
 * SECURITY WARNING:
 * - This key is ONLY imported in server actions ('use server' files)
 * - NEVER import this in client components ('use client' files)
 * - Next.js tree-shaking prevents bundling in client, but best practice is to only import in server contexts
 * - If you need the deployer ADDRESS (public), import from @/config/constants instead
 *
 * @example
 * // ✅ Correct usage (server action):
 * import { DEPLOYER_PRIVATE_KEY } from '@/config/env'
 *
 * // ❌ WRONG (client component):
 * import { DEPLOYER_PRIVATE_KEY } from '@/config/env' // DO NOT DO THIS!
 */
export const DEPLOYER_PRIVATE_KEY = getString('DEPLOYER_PRIVATE_KEY', '')

export const POLYGON_AMOY_RPC =
	getString('POLYGON_AMOY_RPC', '') || 'https://rpc-amoy.polygon.technology'

// ---------------------------------------------------------------------------
// Logger fine-tuning (server-side only, but harmless on the client)
// ---------------------------------------------------------------------------

export const LOG_LEVEL = getString('LOG_LEVEL', '') || undefined
export const LOG_COMPACT: boolean = getString('LOG_COMPACT', '') !== 'false'

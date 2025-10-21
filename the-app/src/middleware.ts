import { type NextRequest, NextResponse } from 'next/server'

import { NEXT_PUBLIC_CLIENT_ACCOUNT_URL } from '@/config/env'
import { authClient } from '@/lib/auth-client'
import logger from '@/lib/logger'

/**
 * returns the current session or null
 */
const fetchSession = async (req: NextRequest) => {
	const cookie = req.headers.get('cookie') ?? ''

	const { data } = await authClient.getSession({
		fetchOptions: { headers: { cookie }, cache: 'no-store' },
	})

	return data ?? null
}

export const middleware = async (req: NextRequest) => {
	const session = await fetchSession(req)

	// redirect unauthenticated users
	if (!session) {
		logger.info('Redirecting unauthenticated user', { path: req.nextUrl.pathname })
		return NextResponse.redirect(`${NEXT_PUBLIC_CLIENT_ACCOUNT_URL}/account/signin`)
	}

	// allow authenticated access
	return NextResponse.next()
}

export const config = {
	matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}

// better Auth client configuration for prysm-client-app

import { NEXT_PUBLIC_SERVER_ACCOUNT_URL } from '@/config/env'
import { createAuthClient } from 'better-auth/client'
import {
	adminClient,
	emailOTPClient,
	organizationClient,
	passkeyClient,
	phoneNumberClient,
	twoFactorClient,
} from 'better-auth/client/plugins'

export const authClient = createAuthClient({
	baseURL: NEXT_PUBLIC_SERVER_ACCOUNT_URL,
	plugins: [
		adminClient(),
		emailOTPClient(),
		organizationClient(),
		passkeyClient(),
		phoneNumberClient(),
		twoFactorClient(),
	],
})

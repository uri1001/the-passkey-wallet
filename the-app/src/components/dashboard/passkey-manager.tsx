'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { NEXT_PUBLIC_CLIENT_ACCOUNT_URL } from '@/config/env'
import type { PasskeyInfo } from '@/types/passkey'
import { ExternalLink, Fingerprint, Key } from 'lucide-react'

interface PasskeyManagerProps {
	passkeys: PasskeyInfo[]
	loading: boolean
}

export const PasskeyManager = ({ passkeys, loading }: PasskeyManagerProps) => {
	return (
		<Card className="p-6">
			<div className="flex items-center justify-between mb-4">
				<div className="flex items-center gap-2">
					<Key className="h-5 w-5" />
					<h3 className="text-lg font-semibold text-foreground">Passkeys</h3>
				</div>
				<Button size="sm" asChild>
					<a href={`${NEXT_PUBLIC_CLIENT_ACCOUNT_URL}/account/security`}>
						<ExternalLink className="mr-2 h-4 w-4" />
						Manage Passkeys
					</a>
				</Button>
			</div>

			<Alert className="mb-4">
				<AlertDescription>
					Passkeys are stored securely on your device. They enable Touch ID authentication
					and transaction signing.
				</AlertDescription>
			</Alert>

			{loading ? (
				<div className="space-y-2">
					{[1, 2].map(i => (
						<div key={i} className="h-24 bg-muted/50 animate-pulse rounded" />
					))}
				</div>
			) : passkeys.length === 0 ? (
				<div className="text-center py-8 text-muted-foreground">
					No passkeys found. Add one to get started.
				</div>
			) : (
				<div className="space-y-0">
					{passkeys.map((passkey, index) => (
						<div key={passkey.id}>
							{index > 0 && <Separator />}
							<div className="py-4">
								<div className="flex items-start gap-3">
									<div className="p-2 rounded-full bg-primary/10">
										<Fingerprint className="h-5 w-5 text-primary" />
									</div>

									<div className="flex-1 min-w-0 space-y-2">
										<div className="flex items-center gap-2">
											<span className="font-medium text-foreground">
												{passkey.name}
											</span>
											<Badge variant="outline" className="text-xs">
												{
													new Date(passkey.createdAt)
														.toISOString()
														.split('T')[0]
												}
											</Badge>
										</div>

										<div className="space-y-1">
											<div className="text-xs text-muted-foreground">
												Credential ID:
											</div>
											<div className="font-mono text-xs break-all bg-muted/50 p-2 rounded">
												{passkey.credentialID}
											</div>
										</div>

										{passkey.coordinates && (
											<div className="space-y-1">
												<div className="text-xs text-muted-foreground">
													Public Key (P-256):
												</div>
												<div className="font-mono text-xs space-y-1">
													<div className="flex gap-2 items-start">
														<Badge
															variant="outline"
															className="shrink-0"
														>
															X
														</Badge>
														<span className="break-all bg-muted/50 p-2 rounded flex-1">
															{passkey.coordinates.x}
														</span>
													</div>
													<div className="flex gap-2 items-start">
														<Badge
															variant="outline"
															className="shrink-0"
														>
															Y
														</Badge>
														<span className="break-all bg-muted/50 p-2 rounded flex-1">
															{passkey.coordinates.y}
														</span>
													</div>
												</div>
											</div>
										)}
									</div>
								</div>
							</div>
						</div>
					))}
				</div>
			)}
		</Card>
	)
}

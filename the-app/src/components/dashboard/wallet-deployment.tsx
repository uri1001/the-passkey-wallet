'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import type { PasskeyInfo, PublicKeyCoordinates } from '@/types'
import { CheckCircle2, Fingerprint, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'

interface WalletDeploymentProps {
	open: boolean
	passkeys: PasskeyInfo[]
	onDeploy: (
		publicKey: PublicKeyCoordinates,
		passkeyId: string,
		passkeyName: string,
	) => Promise<void>
	onCancel: () => void
}

export const WalletDeployment = ({ open, passkeys, onDeploy, onCancel }: WalletDeploymentProps) => {
	const [selectedPasskey, setSelectedPasskey] = useState<PasskeyInfo | null>(null)
	const [deploying, setDeploying] = useState(false)
	const [error, setError] = useState<string | null>(null)

	// reset state when dialog closes
	useEffect(() => {
		if (!open) {
			setSelectedPasskey(null)
			setError(null)
			setDeploying(false)
		}
	}, [open])

	const handleDeploy = async () => {
		if (!selectedPasskey?.coordinates) {
			setError('Please select a passkey with valid coordinates')
			return
		}

		setDeploying(true)
		setError(null)

		try {
			// Pass public key, passkey ID, and passkey name to parent
			await onDeploy(selectedPasskey.coordinates, selectedPasskey.id, selectedPasskey.name)
			// if we reach here without error, deployment succeeded - parent will close dialog
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : 'Deployment failed'
			setError(errorMessage)
			setDeploying(false)
		}
	}

	return (
		<Dialog open={open} onOpenChange={open => !open && onCancel()}>
			<DialogContent className="max-w-2xl">
				<DialogHeader>
					<DialogTitle>Deploy Your Wallet</DialogTitle>
					<DialogDescription>
						Select a passkey to use for signing transactions. The public key will be
						stored on-chain.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					{passkeys.length === 0 ? (
						<Alert>
							<AlertDescription>
								No passkeys found. Please add a passkey first.
							</AlertDescription>
						</Alert>
					) : (
						<div className="space-y-2">
							<div className="text-sm font-medium text-foreground">
								Select Passkey:
							</div>
							{passkeys.map(passkey => (
								<Card
									key={passkey.id}
									className={`p-4 cursor-pointer transition-colors ${
										selectedPasskey?.id === passkey.id
											? 'border-primary bg-primary/5'
											: 'hover:border-primary/50'
									}`}
									onClick={() => setSelectedPasskey(passkey)}
								>
									<div className="flex items-start gap-3">
										<Fingerprint className="h-5 w-5 text-primary mt-0.5" />
										<div className="flex-1 space-y-2">
											<div className="font-medium text-foreground">
												{passkey.name}
											</div>
											{passkey.coordinates && (
												<div className="space-y-1 font-mono text-xs text-muted-foreground">
													<div className="flex gap-2">
														<Badge
															variant="outline"
															className="font-mono"
														>
															X
														</Badge>
														<span className="truncate">
															{passkey.coordinates.x}
														</span>
													</div>
													<div className="flex gap-2">
														<Badge
															variant="outline"
															className="font-mono"
														>
															Y
														</Badge>
														<span className="truncate">
															{passkey.coordinates.y}
														</span>
													</div>
												</div>
											)}
										</div>
										{selectedPasskey?.id === passkey.id && (
											<CheckCircle2 className="h-5 w-5 text-primary" />
										)}
									</div>
								</Card>
							))}
						</div>
					)}

					{error && (
						<Alert variant="destructive">
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					<div className="flex justify-end gap-2 pt-4">
						<Button variant="outline" onClick={onCancel} disabled={deploying}>
							Cancel
						</Button>
						<Button onClick={handleDeploy} disabled={!selectedPasskey || deploying}>
							{deploying ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Deploying...
								</>
							) : (
								'Deploy Wallet'
							)}
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	)
}

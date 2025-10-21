'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { formatBalance, truncateAddress } from '@/lib/blockchain/utils'
import { requestTestFunds } from '@/server/request-test-funds'
import type { WalletState, Wallet as WalletType } from '@/types'
import { AlertCircle, CheckCircle2, Coins, Loader2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

interface WalletStatusProps {
	wallet: WalletType | null
	state: WalletState
	onDeploy: () => void
	userEmail?: string
	onBalanceUpdate?: () => void
}

export const WalletStatus = ({
	wallet,
	state,
	onDeploy,
	userEmail,
	onBalanceUpdate,
}: WalletStatusProps) => {
	const [requesting, setRequesting] = useState(false)

	const handleRequestFunds = async () => {
		if (!wallet?.address || !userEmail) return

		setRequesting(true)

		try {
			const result = await requestTestFunds(wallet.address as `0x${string}`, userEmail)

			if (result.success) {
				toast.success(`Sent 0.05 POL to your wallet!`)
				// trigger balance refresh
				if (onBalanceUpdate) {
					onBalanceUpdate()
				}
			} else {
				toast.error(result.error || 'Failed to request funds')
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Request failed'
			toast.error(message)
		} finally {
			setRequesting(false)
		}
	}
	// State: None - Show deploy prompt
	if (state === 'none') {
		return (
			<Card className="p-6">
				<div className="flex flex-col items-center justify-center space-y-4 py-8">
					<div className="rounded-full bg-primary/10 p-4">
						<Wallet className="h-12 w-12 text-primary" />
					</div>
					<div className="text-center space-y-2">
						<h3 className="text-xl font-semibold text-foreground">Set up your wallet</h3>
						<p className="text-muted-foreground max-w-md">
							Use Touch ID to create a secure blockchain wallet. No seed phrases
							required.
						</p>
					</div>
					<Button onClick={onDeploy} size="lg">
						Create Wallet
					</Button>
				</div>
			</Card>
		)
	}

	// State: Deploying - Show loading
	if (state === 'deploying') {
		return (
			<Card className="p-6">
				<div className="flex flex-col items-center justify-center space-y-4 py-8">
					<Skeleton className="h-16 w-16 rounded-full" />
					<div className="text-center space-y-2">
						<h3 className="text-xl font-semibold text-foreground">
							Creating your wallet...
						</h3>
						<p className="text-muted-foreground">This may take a few seconds</p>
					</div>
				</div>
			</Card>
		)
	}

	// State: Error
	if (state === 'error') {
		return (
			<Card className="p-6 border-destructive">
				<div className="flex flex-col items-center justify-center space-y-4 py-8">
					<AlertCircle className="h-12 w-12 text-destructive" />
					<div className="text-center space-y-2">
						<h3 className="text-xl font-semibold text-foreground">Deployment failed</h3>
						<p className="text-muted-foreground">
							Please try again or check your connection
						</p>
					</div>
					<Button onClick={onDeploy} variant="outline">
						Try Again
					</Button>
				</div>
			</Card>
		)
	}

	// State: Active - Show wallet info
	if (state === 'active' && wallet) {
		return (
			<Card className="p-6">
				<div className="space-y-4">
					<div className="flex items-center justify-between">
						<h3 className="text-lg font-semibold text-foreground">Wallet</h3>
						<Badge variant="outline" className="gap-1">
							<CheckCircle2 className="h-3 w-3" />
							Active on {BLOCKCHAIN_CONFIG.CHAIN_NAME}
						</Badge>
					</div>

					{wallet.passkeyName && (
						<div className="space-y-2">
							<div className="text-sm text-muted-foreground">Passkey</div>
							<div className="text-sm text-foreground">{wallet.passkeyName}</div>
						</div>
					)}

					<div className="space-y-2">
						<div className="text-sm text-muted-foreground">Address</div>
						<div className="font-mono text-sm text-foreground">
							{truncateAddress(wallet.address, 6)}
						</div>
					</div>

					<div className="space-y-2">
						<div className="flex items-center gap-2">
							<div className="text-sm text-muted-foreground">Balance</div>
							{parseFloat(wallet.balance) < 0.01 && (
								<Badge
									variant="outline"
									className="bg-warning/10 text-warning border-warning"
								>
									Low Balance
								</Badge>
							)}
						</div>
						<div className="text-3xl font-bold text-foreground">
							{formatBalance(wallet.balance)} {BLOCKCHAIN_CONFIG.NATIVE_TOKEN}
						</div>
					</div>

					{parseFloat(wallet.balance) < 0.01 && (
						<Button
							variant="outline"
							onClick={handleRequestFunds}
							disabled={requesting}
							className="w-full gap-2"
						>
							{requesting ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin" />
									Sending funds...
								</>
							) : (
								<>
									<Coins className="h-4 w-4" />
									Request Test Funds (0.05 POL)
								</>
							)}
						</Button>
					)}

					{wallet.deploymentTx && (
						<div className="pt-2 border-t">
							<a
								href={`${BLOCKCHAIN_CONFIG.EXPLORER_URL}/tx/${wallet.deploymentTx}`}
								target="_blank"
								rel="noopener noreferrer"
								className="text-sm text-primary hover:underline"
							>
								View deployment transaction →
							</a>
						</div>
					)}
				</div>
			</Card>
		)
	}

	return null
}

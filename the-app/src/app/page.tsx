'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { BlockchainInspector } from '@/components/dashboard/blockchain-inspector'
import { PasskeyManager } from '@/components/dashboard/passkey-manager'
import { TransactionForm } from '@/components/dashboard/transaction-form'
import { TransactionHistory } from '@/components/dashboard/transaction-history'
import { WalletDeployment } from '@/components/dashboard/wallet-deployment'
import { WalletStatus } from '@/components/dashboard/wallet-status'
import { Navbar } from '@/components/layout/navbar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { usePasskey } from '@/hooks/usePasskey'
import { useTransactions } from '@/hooks/useTransactions'
import { useWallet } from '@/hooks/useWallet'
import { authClient } from '@/lib/auth-client'
import { generateSalt } from '@/lib/blockchain/utils'
import type { BlockchainMessage } from '@/types/blockchain'
import type { PublicKeyCoordinates } from '@/types/passkey'
import type { TransactionFormData } from '@/types/transaction'

const HomePage = () => {
	// Get real session from better-auth (client-side) - following prysm-client-account pattern
	const [session, setSession] = useState<{
		user: {
			id: string
			name: string | null
			email: string
			image: string | null
		}
	} | null>(null)
	const [sessionLoading, setSessionLoading] = useState(true)

	useEffect(() => {
		const loadSession = async () => {
			const { data, error } = await authClient.getSession()
			if (error) {
				// eslint-disable-next-line no-console
				console.error('Could not load session:', error)
				setSessionLoading(false)
				return
			}
			if (data && 'user' in data) {
				setSession(
					data as {
						user: {
							id: string
							name: string | null
							email: string
							image: string | null
						}
					},
				)
			}
			setSessionLoading(false)
		}
		void loadSession()
	}, [])

	// Hooks
	const passkey = usePasskey()
	const wallet = useWallet(passkey.passkeys, session?.user?.email) // Pass passkeys and email for auto-discovery
	const transactions = useTransactions(wallet.wallet?.address)

	// State
	const [showDeployDialog, setShowDeployDialog] = useState(false)
	const [blockchainMessages, setBlockchainMessages] = useState<BlockchainMessage[]>([])

	// Add blockchain message
	const addBlockchainMessage = (message: Omit<BlockchainMessage, 'timestamp'>) => {
		setBlockchainMessages(prev => [{ ...message, timestamp: Date.now() }, ...prev])
	}

	// Handle wallet deployment
	const handleDeployWallet = async () => {
		if (passkey.passkeys.length === 0) {
			toast.error('Please add a passkey first')
			return
		}
		setShowDeployDialog(true)
	}

	const handleDeployConfirm = async (
		publicKey: PublicKeyCoordinates,
		passkeyId: string,
		passkeyName: string,
	) => {
		// Validate session before deployment
		if (!session?.user?.email) {
			toast.error('User email not found in session. Please sign in again.')
			throw new Error('User email not found in session')
		}

		// Log public key extraction
		addBlockchainMessage({
			title: 'Public Key Extracted',
			description: 'P-256 public key coordinates extracted from passkey',
			data: {
				x: publicKey.x,
				y: publicKey.y,
				algorithm: 'ES256 (P-256)',
			},
		})

		// Log wallet address computation (deterministic CREATE2)
		const salt = generateSalt(session.user.email)
		addBlockchainMessage({
			title: 'Wallet Address Computed',
			description: 'Deterministic address calculated using CREATE2',
			data: {
				salt,
				factory: BLOCKCHAIN_CONFIG.FACTORY_ADDRESS,
				userEmail: session.user.email,
				method: 'CREATE2 (deterministic)',
			},
		})

		// Deploy wallet (requires user email for deterministic salt)
		const deployedWallet = await wallet.deploy(
			publicKey,
			session.user.email,
			passkeyId,
			passkeyName,
		)

		if (deployedWallet) {
			// Log deployment success with gas cost
			addBlockchainMessage({
				title: 'Wallet Deployed',
				description: 'Smart contract wallet deployed on-chain via PasskeyFactory7212',
				data: {
					address: deployedWallet.address,
					publicKey: {
						x: publicKey.x,
						y: publicKey.y,
					},
					deploymentTx: deployedWallet.deploymentTx || 'N/A',
					gasUsed: deployedWallet.gasUsed ? `${deployedWallet.gasUsed} gas` : 'N/A',
					chain: 'Polygon Amoy (80002)',
					factory: BLOCKCHAIN_CONFIG.FACTORY_ADDRESS,
				},
			})

			toast.success('Wallet deployed successfully!')
			setShowDeployDialog(false)
		} else {
			// deployment failed - error already shown by wallet.deploy()
			const errorMessage = wallet.error || 'Deployment failed'
			toast.error(errorMessage)
			throw new Error(errorMessage)
		}
	}

	// Handle transaction submission
	const handleSendTransaction = async (formData: TransactionFormData) => {
		// Send transaction
		const result = await transactions.sendTransaction(formData)

		if (result.success) {
			// check if signature exists (type narrowing)
			if ('signature' in result && result.signature) {
				// Log transaction parameters FIRST (security & execution params)
				addBlockchainMessage({
					title: 'Transaction Parameters',
					description: 'Security and execution parameters for PasskeyWallet7212',
					data: {
						nonce: result.nonce || 'N/A',
						deadline: result.deadline
							? new Date(result.deadline * 1000).toISOString()
							: 'N/A',
						gasLimit: result.gasLimit === '0' ? '0 (forward all gas)' : result.gasLimit,
						chainId: BLOCKCHAIN_CONFIG.CHAIN_ID,
					},
				})

				// Log transaction hash creation and signature together
				addBlockchainMessage({
					title: 'Transaction Hash Created',
					description: 'Keccak256 hash of transaction data (EIP-191 format)',
					data: {
						to: formData.to,
						amount: formData.amount + ' POL',
						messageHash: result.signature.messageHash,
					},
				})

				addBlockchainMessage({
					title: 'Transaction Signed',
					description: 'WebAuthn signature created with Touch ID',
					data: {
						r: result.signature.r,
						s: result.signature.s,
						messageHash: result.signature.messageHash,
						verification: 'RIP-7212 Precompile (0x0100)',
					},
				})
			}

			if (result.txHash) {
				// Log confirmation with gas and block details
				addBlockchainMessage({
					title: 'Transaction Confirmed',
					description: 'Transaction executed and confirmed on blockchain',
					data: {
						txHash: result.txHash,
						gasUsed: result.gasUsed ? `${result.gasUsed} gas` : 'N/A',
						blockNumber: result.blockNumber || 'N/A',
						status: 'confirmed',
						explorer: `https://amoy.polygonscan.com/tx/${result.txHash}`,
					},
				})
			}
		}

		return result
	}

	// show loading state while session is being fetched
	if (sessionLoading) {
		return (
			<div className="min-h-screen bg-background">
				<Navbar session={null} />
				<main className="container mx-auto px-4 py-8 max-w-7xl">
					<div className="flex items-center justify-center py-20">
						<div className="text-muted-foreground">Loading...</div>
					</div>
				</main>
			</div>
		)
	}

	return (
		<div className="min-h-screen bg-background">
			<Navbar session={session} />

			<main className="container mx-auto px-4 py-8 max-w-7xl">
				<div className="space-y-6">
					{/* Header */}
					<div className="space-y-2">
						<h1 className="text-4xl font-bold text-foreground">Passkey Wallet</h1>
						<p className="text-muted-foreground">
							Control your blockchain wallet with Touch ID. No seed phrases, no
							passwords.
						</p>
					</div>

					{/* Wallet Status */}
					<WalletStatus
						wallet={wallet.wallet}
						state={wallet.state}
						onDeploy={handleDeployWallet}
						userEmail={session?.user?.email}
						onBalanceUpdate={wallet.refreshBalance}
					/>

					{/* Tabs */}
					{wallet.state === 'active' && (
						<Tabs defaultValue="dashboard" className="space-y-6">
							<TabsList className="grid w-full grid-cols-4">
								<TabsTrigger value="dashboard">Dashboard</TabsTrigger>
								<TabsTrigger value="transactions">Transactions</TabsTrigger>
								<TabsTrigger value="passkeys">Passkeys</TabsTrigger>
								<TabsTrigger value="inspector">Inspector</TabsTrigger>
							</TabsList>

							<TabsContent value="dashboard" className="space-y-6">
								<TransactionForm onSubmit={handleSendTransaction} />
							</TabsContent>

							<TabsContent value="transactions">
								<TransactionHistory
									transactions={transactions.transactions}
									loading={transactions.loading}
								/>
							</TabsContent>

							<TabsContent value="passkeys">
								<PasskeyManager
									passkeys={passkey.passkeys}
									loading={passkey.loading}
								/>
							</TabsContent>

							<TabsContent value="inspector">
								<BlockchainInspector messages={blockchainMessages} />
							</TabsContent>
						</Tabs>
					)}

					{/* Show passkeys even without wallet */}
					{wallet.state === 'none' && (
						<PasskeyManager passkeys={passkey.passkeys} loading={passkey.loading} />
					)}
				</div>
			</main>

			{/* Deployment Dialog */}
			<WalletDeployment
				open={showDeployDialog}
				passkeys={passkey.passkeys}
				onDeploy={handleDeployConfirm}
				onCancel={() => setShowDeployDialog(false)}
			/>
		</div>
	)
}

export default HomePage

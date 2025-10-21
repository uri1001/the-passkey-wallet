'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { DEPLOYER_ADDRESS } from '@/config/constants'
import type { TransactionFormData, TransactionSignature } from '@/types'
import { CheckCircle2, CornerDownLeft, Fingerprint, Loader2, Send } from 'lucide-react'
import { useState } from 'react'
import { isAddress } from 'viem'

interface TransactionFormProps {
	onSubmit: (data: TransactionFormData) => Promise<{
		success: boolean
		txHash?: string
		signature?: TransactionSignature
		error?: string
	}>
}

export const TransactionForm = ({ onSubmit }: TransactionFormProps) => {
	const [formData, setFormData] = useState<TransactionFormData>({
		to: '',
		amount: '',
	})
	const [loading, setLoading] = useState(false)
	const [result, setResult] = useState<{
		success: boolean
		txHash?: string
		signature?: TransactionSignature
		error?: string
	} | null>(null)

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()

		// Validation
		if (!isAddress(formData.to)) {
			setResult({ success: false, error: 'Invalid recipient address' })
			return
		}

		const amount = parseFloat(formData.amount)
		if (isNaN(amount) || amount <= 0) {
			setResult({ success: false, error: 'Amount must be greater than 0' })
			return
		}

		setLoading(true)
		setResult(null)

		try {
			const res = await onSubmit(formData)
			setResult(res)

			if (res.success) {
				// Reset form on success
				setFormData({ to: '', amount: '' })
			}
		} catch (err) {
			setResult({
				success: false,
				error: err instanceof Error ? err.message : 'Transaction failed',
			})
		} finally {
			setLoading(false)
		}
	}

	return (
		<Card className="p-6">
			<form onSubmit={handleSubmit} className="space-y-4">
				<div className="flex items-center gap-2 mb-4">
					<Send className="h-5 w-5" />
					<h3 className="text-lg font-semibold text-foreground">Send Transaction</h3>
				</div>

				<div className="space-y-2">
					<label className="text-sm font-medium text-foreground">Recipient Address</label>
					<div className="flex gap-2">
						<Input
							placeholder="0x..."
							value={formData.to}
							onChange={e => setFormData({ ...formData, to: e.target.value })}
							disabled={loading}
							className="flex-1"
						/>
						<Button
							type="button"
							variant="outline"
							size="icon"
							onClick={() => setFormData({ ...formData, to: DEPLOYER_ADDRESS })}
							disabled={loading}
							title="Return test funds to deployer"
						>
							<CornerDownLeft className="h-4 w-4" />
						</Button>
					</div>
					<p className="text-xs text-muted-foreground">
						Click ↩️ to return test funds to deployer
					</p>
				</div>

				<div className="space-y-2">
					<label className="text-sm font-medium text-foreground">
						Amount ({BLOCKCHAIN_CONFIG.NATIVE_TOKEN})
					</label>
					<Input
						type="number"
						step="0.0001"
						placeholder="0.0"
						value={formData.amount}
						onChange={e => setFormData({ ...formData, amount: e.target.value })}
						disabled={loading}
					/>
				</div>

				{result && (
					<>
						<Separator />
						{result.success ? (
							<Alert className="border-success bg-success/10">
								<CheckCircle2 className="h-4 w-4 text-success" />
								<AlertDescription className="space-y-2">
									<div className="font-medium text-success">
										Transaction sent successfully!
									</div>
									{result.txHash && (
										<div className="text-xs space-y-1">
											<div className="font-mono break-all">
												{result.txHash}
											</div>
											<a
												href={`${BLOCKCHAIN_CONFIG.EXPLORER_URL}/tx/${result.txHash}`}
												target="_blank"
												rel="noopener noreferrer"
												className="text-primary hover:underline"
											>
												View on explorer →
											</a>
										</div>
									)}
									{result.signature && (
										<div className="space-y-1 pt-2 border-t">
											<div className="font-medium text-xs text-foreground">
												Signature:
											</div>
											<div className="font-mono text-xs space-y-1">
												<div className="flex gap-2">
													<Badge variant="outline">R</Badge>
													<span className="break-all">
														{result.signature.r}
													</span>
												</div>
												<div className="flex gap-2">
													<Badge variant="outline">S</Badge>
													<span className="break-all">
														{result.signature.s}
													</span>
												</div>
											</div>
										</div>
									)}
								</AlertDescription>
							</Alert>
						) : (
							<Alert variant="destructive">
								<AlertDescription>{result.error}</AlertDescription>
							</Alert>
						)}
					</>
				)}

				<Button type="submit" className="w-full" disabled={loading}>
					{loading ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							Signing with Touch ID...
						</>
					) : (
						<>
							<Fingerprint className="mr-2 h-4 w-4" />
							Send Transaction
						</>
					)}
				</Button>

				<p className="text-xs text-muted-foreground text-center">
					Touch ID prompt will appear to sign the transaction
				</p>
			</form>
		</Card>
	)
}

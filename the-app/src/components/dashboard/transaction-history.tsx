'use client'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { BLOCKCHAIN_CONFIG } from '@/config/blockchain'
import { formatBalance, truncateAddress } from '@/lib/blockchain/utils'
import type { Transaction } from '@/types/transaction'
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Wallet } from 'lucide-react'

interface TransactionHistoryProps {
	transactions: Transaction[]
	loading: boolean
}

export const TransactionHistory = ({ transactions, loading }: TransactionHistoryProps) => {
	if (loading) {
		return (
			<Card className="p-6">
				<h3 className="text-lg font-semibold text-foreground mb-4">Transaction History</h3>
				<div className="space-y-2">
					{[1, 2, 3].map(i => (
						<div key={i} className="h-16 bg-muted/50 animate-pulse rounded" />
					))}
				</div>
			</Card>
		)
	}

	if (transactions.length === 0) {
		return (
			<Card className="p-6">
				<h3 className="text-lg font-semibold text-foreground mb-4">Transaction History</h3>
				<div className="text-center py-8 text-muted-foreground">No transactions yet</div>
			</Card>
		)
	}

	const getStatusColor = (status: Transaction['status']) => {
		switch (status) {
			case 'confirmed':
				return 'default'
			case 'pending':
				return 'secondary'
			case 'failed':
				return 'destructive'
		}
	}

	const getIcon = (type: Transaction['type']) => {
		switch (type) {
			case 'send':
				return <ArrowUpRight className="h-4 w-4" />
			case 'receive':
				return <ArrowDownLeft className="h-4 w-4" />
			case 'deploy':
				return <Wallet className="h-4 w-4" />
		}
	}

	return (
		<Card className="p-6">
			<h3 className="text-lg font-semibold text-foreground mb-4">Transaction History</h3>
			<div className="space-y-0">
				{transactions.map((tx, index) => (
					<div key={tx.id}>
						{index > 0 && <Separator />}
						<div className="py-4 flex items-center gap-4">
							<div
								className={`p-2 rounded-full ${
									tx.type === 'send'
										? 'bg-warning/10 text-warning'
										: tx.type === 'receive'
											? 'bg-success/10 text-success'
											: 'bg-info/10 text-info'
								}`}
							>
								{getIcon(tx.type)}
							</div>

							<div className="flex-1 min-w-0">
								<div className="flex items-center gap-2 mb-1">
									<span className="font-medium capitalize text-foreground">
										{tx.type}
									</span>
									<Badge variant={getStatusColor(tx.status)} className="text-xs">
										{tx.status}
									</Badge>
								</div>
								<div className="text-sm text-muted-foreground font-mono">
									{tx.type === 'send' ? 'To: ' : 'From: '}
									{truncateAddress(tx.type === 'send' ? tx.to : tx.from, 4)}
								</div>
								<div className="text-xs text-muted-foreground">
									{new Date(tx.timestamp).toLocaleString()}
								</div>
							</div>

							<div className="text-right">
								<div className="font-medium text-foreground">
									{tx.type === 'send' ? '-' : '+'}
									{formatBalance(tx.amount)} {BLOCKCHAIN_CONFIG.NATIVE_TOKEN}
								</div>
								<a
									href={`${BLOCKCHAIN_CONFIG.EXPLORER_URL}/tx/${tx.txHash}`}
									target="_blank"
									rel="noopener noreferrer"
									className="text-xs text-primary hover:underline inline-flex items-center gap-1"
								>
									View <ExternalLink className="h-3 w-3" />
								</a>
							</div>
						</div>
					</div>
				))}
			</div>
		</Card>
	)
}

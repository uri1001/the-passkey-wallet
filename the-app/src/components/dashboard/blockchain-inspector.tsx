'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { BlockchainMessage } from '@/types/blockchain'
import { Check, Code2, Copy, Eye } from 'lucide-react'
import { useState } from 'react'

interface BlockchainInspectorProps {
	messages: BlockchainMessage[]
}

export const BlockchainInspector = ({ messages }: BlockchainInspectorProps) => {
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

	const copyToClipboard = (text: string, index: number) => {
		navigator.clipboard.writeText(text)
		setCopiedIndex(index)
		setTimeout(() => setCopiedIndex(null), 2000)
	}

	if (messages.length === 0) {
		return (
			<Card className="p-6">
				<div className="flex items-center gap-2 mb-4">
					<Code2 className="h-5 w-5" />
					<h3 className="text-lg font-semibold text-foreground">Blockchain Inspector</h3>
				</div>
				<div className="text-center py-8 space-y-2">
					<div className="text-muted-foreground">No messages in this session yet.</div>
					<div className="text-xs text-muted-foreground">
						Inspector shows cryptographic operations performed in the current session
						only.
						<br />
						For transaction history, check the Transactions tab.
					</div>
				</div>
			</Card>
		)
	}

	return (
		<Card className="p-6">
			<div className="flex items-center gap-2 mb-4">
				<Code2 className="h-5 w-5" />
				<h3 className="text-lg font-semibold text-foreground">Blockchain Inspector</h3>
				<Badge variant="outline">{messages.length} messages</Badge>
			</div>

			<div className="space-y-4">
				{messages.map((message, index) => (
					<div key={index} className="border rounded-lg p-4 space-y-3">
						<div className="flex items-start justify-between">
							<div className="space-y-1">
								<div className="font-medium text-foreground">{message.title}</div>
								<div className="text-sm text-muted-foreground">
									{message.description}
								</div>
								<div className="text-xs text-muted-foreground">
									{new Date(message.timestamp).toLocaleString()}
								</div>
							</div>
							<Badge variant="secondary" className="shrink-0">
								<Eye className="mr-1 h-3 w-3" />
								Message #{messages.length - index}
							</Badge>
						</div>

						<Separator />

						<div className="space-y-2">
							{Object.entries(message.data).map(([key, value], dataIndex) => (
								<div key={key} className="space-y-1">
									<div className="text-xs font-medium text-muted-foreground uppercase">
										{key}:
									</div>
									<div className="relative group">
										<pre className="font-mono text-xs bg-muted/50 p-3 rounded overflow-x-auto">
											{typeof value === 'object'
												? JSON.stringify(value, null, 2)
												: String(value)}
										</pre>
										<Button
											size="sm"
											variant="ghost"
											className="absolute top-2 right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
											onClick={() =>
												copyToClipboard(
													typeof value === 'object'
														? JSON.stringify(value)
														: String(value),
													index * 100 + dataIndex,
												)
											}
										>
											{copiedIndex === index * 100 + dataIndex ? (
												<Check className="h-3 w-3 text-green-500" />
											) : (
												<Copy className="h-3 w-3" />
											)}
										</Button>
									</div>
								</div>
							))}
						</div>
					</div>
				))}
			</div>
		</Card>
	)
}

'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NEXT_PUBLIC_CLIENT_ACCOUNT_URL } from '@/config/env'
import { authClient } from '@/lib/auth-client'
import { LogOut, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface UserDropdownProps {
	session: {
		user: {
			name: string | null
			email: string
			image?: string | null
		}
	} | null
}

export const UserDropdown = ({ session }: UserDropdownProps) => {
	const router = useRouter()

	const handleSignOut = async () => {
		try {
			await authClient.signOut()
			// redirect to account signin
			router.push(`${NEXT_PUBLIC_CLIENT_ACCOUNT_URL}/account/signin`)
		} catch (error) {
			// eslint-disable-next-line no-console
			console.error('Failed to sign out:', error)
		}
	}

	if (!session) {
		return null
	}

	const initials = session.user.name
		? session.user.name
				.split(' ')
				.map(n => n[0])
				.join('')
				.toUpperCase()
				.slice(0, 2)
		: session.user.email[0].toUpperCase()

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					className="relative h-9 w-9 rounded-full hover:bg-accent transition-colors"
				>
					<Avatar className="h-9 w-9">
						<AvatarFallback className="bg-primary text-primary-foreground">
							{initials}
						</AvatarFallback>
					</Avatar>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent className="w-56" align="end" forceMount>
				<DropdownMenuLabel className="font-normal">
					<div className="flex flex-col space-y-1">
						<p className="text-sm font-medium leading-none text-foreground">
							{session.user.name}
						</p>
						<p className="text-xs leading-none text-muted-foreground">
							{session.user.email}
						</p>
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<a
						href={`${NEXT_PUBLIC_CLIENT_ACCOUNT_URL}/account`}
						className="cursor-pointer flex items-center"
					>
						<User className="mr-2 h-4 w-4" />
						<span>Account Dashboard</span>
					</a>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					onClick={handleSignOut}
					className="cursor-pointer text-destructive"
				>
					<LogOut className="mr-2 h-4 w-4" />
					<span>Sign Out</span>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

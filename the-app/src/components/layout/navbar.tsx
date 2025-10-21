'use client'

import Link from 'next/link'

import { UserDropdown } from './user-dropdown'

interface NavbarProps {
	session: {
		user: {
			name: string | null
			email: string
			image?: string | null
		}
	} | null
}

export const Navbar = ({ session }: NavbarProps) => {
	return (
		<header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
			<div className="container mx-auto px-6 py-4 flex items-center justify-between">
				{/* Logo / Brand */}
				<Link
					href="/"
					className="text-xl font-semibold tracking-tight text-foreground transition-colors hover:opacity-80"
				>
					Prysm
				</Link>

				{/* User Dropdown */}
				<UserDropdown session={session} />
			</div>
		</header>
	)
}

import type { Config } from 'tailwindcss'

const config: Config = {
	darkMode: ['class'],
	content: [
		'./src/pages/**/*.{js,ts,jsx,tsx,mdx}',
		'./src/components/**/*.{js,ts,jsx,tsx,mdx}',
		'./src/app/**/*.{js,ts,jsx,tsx,mdx}',
	],
	theme: {
		extend: {
			/* ===================================
			   SHAPE SYSTEM - Border Radius
			   Usage: rounded-sm, rounded-lg, rounded-full
			   ================================== */
			borderRadius: {
				sm: 'var(--radius-sm)', // 4px - tight corners
				md: 'var(--radius-md)', // 8px - standard
				lg: 'var(--radius-lg)', // 12px - cards
				xl: 'var(--radius-xl)', // 16px - large surfaces
				'2xl': 'var(--radius-2xl)', // 24px - hero elements
				full: 'var(--radius-full)', // pills/circles
			},

			/* ===================================
			   ELEVATION SYSTEM - Shadows
			   Usage: shadow-sm, shadow-lg
			   ================================== */
			boxShadow: {
				sm: 'var(--shadow-sm)',
				md: 'var(--shadow-md)',
				DEFAULT: 'var(--shadow-md)', // default shadow
				lg: 'var(--shadow-lg)',
				xl: 'var(--shadow-xl)',
				'2xl': 'var(--shadow-2xl)',
			},

			/* ===================================
			   COLOR SYSTEM
			   All colors are semantic and theme-aware
			   ================================== */
			colors: {
				/* Base UI Colors (shadcn foundation) */
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))',
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))',
				},
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))',
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))',
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
				},
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',

				/* Brand Colors - Ready for your brand palette! */
				/* Usage: bg-brand-primary, text-brand-primary-foreground */
				brand: {
					primary: 'hsl(var(--brand-primary))',
					'primary-foreground': 'hsl(var(--brand-primary-foreground))',
					secondary: 'hsl(var(--brand-secondary))',
					'secondary-foreground': 'hsl(var(--brand-secondary-foreground))',
					accent: 'hsl(var(--brand-accent))',
					'accent-foreground': 'hsl(var(--brand-accent-foreground))',
				},

				/* CTA Colors - For conversion-focused elements */
				/* Usage: bg-cta, hover:bg-cta-hover */
				cta: {
					DEFAULT: 'hsl(var(--cta))',
					foreground: 'hsl(var(--cta-foreground))',
					hover: 'hsl(var(--cta-hover))',
				},

				/* Functional Colors - For user feedback */
				/* Usage: bg-success, text-warning, border-error */
				success: {
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--success-foreground))',
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))',
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))',
				},
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0',
					},
					to: {
						height: 'var(--radix-accordion-content-height)',
					},
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)',
					},
					to: {
						height: '0',
					},
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
			},
		},
	},
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	plugins: [require('tailwindcss-animate')],
}

export default config

import { FlatCompat } from '@eslint/eslintrc'
import prettierPlugin from 'eslint-plugin-prettier'

const compat = new FlatCompat({
	baseDirectory: import.meta.dirname,
})

const eslintConfig = [
	{
		ignores: ['node_modules/**', '.next/**', 'out/**', 'build/**', 'next-env.d.ts'],
	},
	...compat.extends('next/core-web-vitals', 'next/typescript', 'prettier'),
	{
		plugins: {
			prettier: prettierPlugin,
		},
		rules: {
			eqeqeq: 'error',
			'no-console': 'error',
			'func-style': ['error', 'expression', { allowArrowFunctions: true }],
			'prettier/prettier': 'warn',

			// disable img element warning - we intentionally use <img> for SVGs
			// because Next.js Image optimization breaks SVG rendering with restrictive CSP
			'@next/next/no-img-element': 'off',

			'react/forbid-dom-props': [
				'error',
				{
					forbid: [
						{
							propName: 'style',
							message:
								'Inline styles are forbidden. Use Tailwind classes or global.css utilities instead.',
						},
					],
				},
			],
		},
	},
]

export default eslintConfig

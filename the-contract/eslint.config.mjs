import pluginJs from '@eslint/js'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/** @type {import('eslint').Linter.Config[]} */
export default [
    // config envs
    {
        languageOptions: {
            globals: { ...globals.browser, ...globals.node },
        },
    },
    // config parsers
    {
        files: ['**/*.{js,mjs,cjs,ts}'],
    },
    {
        files: ['**/*.js'],
        languageOptions: { sourceType: 'commonjs' },
    },
    // syntax rules
    pluginJs.configs.recommended,
    ...tseslint.configs.recommended,
    prettier,
    {
        files: ['**/*.ts'],
        rules: {
            'func-style': ['error', 'expression', { allowArrowFunctions: true }],
        },
    },
    {
        files: ['tests/**/*.ts', 'scripts/**/*.ts'],
        rules: {
            '@typescript-eslint/no-explicit-any': 'off', // Allow any in tests/scripts (catch blocks, SubtleCrypto)
        },
    },
    {
        rules: {},
    },
    // ignore files
    {
        ignores: [
            '.env',
            'node_modules/*',
            'cache/*',
            'artifacts/*',
            'typechain/*',
            'typechain-types/*',
            'coverage/*',
            'coverage.json',
            'ignition/deployments/*',
        ],
    },
]

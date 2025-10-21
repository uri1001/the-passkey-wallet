import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
	testDir: './test',
	outputDir: './test/test-results',
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : 1,
	reporter: [['html', { outputFolder: './test/playwright-report' }]],
	use: {
		baseURL: `http://localhost:${process.env.CLIENT_STUDIO_PORT}`,
		trace: 'on-first-retry',
		screenshot: 'only-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'webkit',
			use: { ...devices['Desktop Safari'] },
		},
		{
			name: 'firefox',
			use: { ...devices['Desktop Firefox'] },
		},
	],
})

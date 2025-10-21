'use server'

// structured logging with Pino (Cloud Events format)
// browser-safe: exports no-op stub when running in browser to avoid bundling Pino

import { LOG_COMPACT, LOG_LEVEL } from '@/config/env'

// type-only import so it doesn't end up in the browser bundle
import type { Logger as PinoLogger } from 'pino'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Logger {
	debug: (msg: string, extra?: Record<string, unknown>) => void
	info: (msg: string, extra?: Record<string, unknown>) => void
	warn: (msg: string, extra?: Record<string, unknown>) => void
	error: (msg: string, extra?: Record<string, unknown> | Error) => void
	fatal: (msg: string, extra?: Record<string, unknown> | Error) => void
	withContext: (ctx: Record<string, unknown>) => Logger
}

// ---------------------------------------------------------------------------
// Server-side implementation
// ---------------------------------------------------------------------------

let pinoInstance: PinoLogger | null = null

const getPino = (): PinoLogger => {
	if (pinoInstance) return pinoInstance

	// dynamic import so Pino only loads server-side
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const pino = require('pino')

	pinoInstance = pino({
		level: LOG_LEVEL || 'debug',
		...(LOG_COMPACT
			? {
					// compact single-line format for development
					transport: {
						target: 'pino-pretty',
						options: {
							colorize: true,
							translateTime: 'HH:MM:ss',
							ignore: 'pid,hostname',
							singleLine: true,
						},
					},
				}
			: {}),
	})

	return pinoInstance as PinoLogger
}

const createServerLogger = (baseContext?: Record<string, unknown>): Logger => {
	const pino = getPino()
	const child = baseContext ? pino.child(baseContext) : pino

	const logWithCloudEvents = (
		level: 'debug' | 'info' | 'warn' | 'error' | 'fatal',
		msg: string,
		extra?: Record<string, unknown> | Error,
	) => {
		const cloudEvent = {
			specversion: '1.0',
			type: `com.prysmlabs.client-app.log.${level}`,
			source: '/prysm-client-app',
			id: crypto.randomUUID(),
			time: new Date().toISOString(),
			data: {
				message: msg,
				...(extra instanceof Error
					? { error: { message: extra.message, stack: extra.stack, name: extra.name } }
					: extra),
			},
		}

		child[level](cloudEvent)
	}

	return {
		debug: (msg, extra) => logWithCloudEvents('debug', msg, extra),
		info: (msg, extra) => logWithCloudEvents('info', msg, extra),
		warn: (msg, extra) => logWithCloudEvents('warn', msg, extra),
		error: (msg, extra) => logWithCloudEvents('error', msg, extra),
		fatal: (msg, extra) => logWithCloudEvents('fatal', msg, extra),
		withContext: ctx => createServerLogger({ ...baseContext, ...ctx }),
	}
}

// ---------------------------------------------------------------------------
// Browser-side stub
// ---------------------------------------------------------------------------

const createBrowserLogger = (baseContext?: Record<string, unknown>): Logger => {
	const noop = () => {
		/* no-op */
	}

	return {
		debug: noop,
		info: noop,
		warn: noop,
		error: noop,
		fatal: noop,
		withContext: () => createBrowserLogger(baseContext),
	}
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

// check if we're running in the browser
const isBrowser = typeof window !== 'undefined'

const logger: Logger = isBrowser ? createBrowserLogger() : createServerLogger()

export default logger

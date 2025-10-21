'use client'

// custom hook for passkey operations

import { authClient } from '@/lib/auth-client'
import { PasskeySigner } from '@/lib/blockchain/passkey-signer'
import type { PasskeyInfo, PublicKeyCoordinates } from '@/types/passkey'
import { useCallback, useEffect, useState } from 'react'

/**
 * custom hook for managing passkey operations
 * handles passkey listing, adding, removing, and public key extraction
 *
 * @returns passkey state and methods
 */
export const usePasskey = () => {
	const [passkeys, setPasskeys] = useState<PasskeyInfo[]>([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)

	/**
	 * load user passkeys from better-auth
	 * extracts P-256 public key coordinates for each passkey
	 */
	const loadPasskeys = useCallback(async (): Promise<void> => {
		setLoading(true)
		setError(null)

		try {
			// fetch passkeys directly from better-auth (client-side)
			const { data, error } = await authClient.passkey.listUserPasskeys()

			if (error || !data) {
				// eslint-disable-next-line no-console
				console.error('Failed to fetch passkeys:', error)
				setPasskeys([])
				setLoading(false)
				return
			}

			// transform API response to PasskeyInfo type and extract coordinates
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const withCoordinates = data.map((pk: any) => {
				const passkeyInfo: PasskeyInfo = {
					id: pk.id,
					name: pk.name || 'Unnamed Passkey',
					credentialID: pk.credentialID,
					publicKey: pk.publicKey,
					createdAt: new Date(pk.createdAt).getTime(),
				}

				try {
					const coordinates = PasskeySigner.extractPublicKey(pk.publicKey)
					return { ...passkeyInfo, coordinates }
				} catch (err) {
					// if extraction fails, return without coordinates
					// eslint-disable-next-line no-console
					console.warn(`Failed to extract public key for passkey ${pk.id}:`, err)
					return passkeyInfo
				}
			})

			setPasskeys(withCoordinates)
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to load passkeys'
			setError(message)
		} finally {
			setLoading(false)
		}
	}, [])

	/**
	 * add new passkey via Touch ID
	 * triggers WebAuthn passkey creation flow
	 *
	 * @returns true if successful, false otherwise
	 */
	const addPasskey = async (): Promise<boolean> => {
		setError(null)

		try {
			// trigger passkey creation via better-auth
			await authClient.passkey.addPasskey()

			// reload passkeys to include the new one
			await loadPasskeys()

			return true
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to add passkey'
			setError(message)
			return false
		}
	}

	/**
	 * delete passkey from user account
	 *
	 * @param passkeyId - ID of passkey to remove
	 * @returns true if successful, false otherwise
	 */
	const deletePasskey = async (passkeyId: string): Promise<boolean> => {
		setError(null)

		try {
			// delete passkey directly via better-auth (client-side)
			const { error } = await authClient.passkey.deletePasskey({
				id: passkeyId,
			})

			if (error) {
				// eslint-disable-next-line no-console
				console.error('Failed to delete passkey:', error)
				setError('Failed to delete passkey')
				return false
			}

			// reload passkeys to update list
			await loadPasskeys()
			return true
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to remove passkey'
			setError(message)
			return false
		}
	}

	/**
	 * extract public key coordinates for specific passkey
	 *
	 * @param passkeyId - ID of passkey
	 * @returns public key coordinates or null if not found
	 */
	const extractPublicKey = (passkeyId: string): PublicKeyCoordinates | null => {
		const passkey = passkeys.find(p => p.id === passkeyId)
		return passkey?.coordinates || null
	}

	// auto-load passkeys on mount
	useEffect(() => {
		loadPasskeys()
	}, [loadPasskeys])

	return {
		passkeys,
		loading,
		error,
		addPasskey,
		deletePasskey,
		extractPublicKey,
		refreshPasskeys: loadPasskeys,
	}
}
